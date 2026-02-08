/**
 * AWS Secrets Manager Client
 * Fetches secrets from AWS Secrets Manager at runtime
 */
const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');

class SecretsManager {
  constructor(config = {}) {
    this.region = config.region || process.env.AWS_REGION || 'us-east-1';
    this.client = new SecretsManagerClient({ region: this.region });
    this.cache = new Map();
    this.cacheTTL = config.cacheTTL || 300000; // 5 minutes
    this.enabled = process.env.USE_AWS_SECRETS === 'true';
  }

  /**
   * Get secret value from AWS Secrets Manager
   */
  async getSecret(secretName) {
    if (!this.enabled) {
      console.log(`[Secrets] AWS Secrets Manager disabled, using env vars`);
      return null;
    }

    // Check cache first
    const cached = this.cache.get(secretName);
    if (cached && Date.now() - cached.timestamp < this.cacheTTL) {
      return cached.value;
    }

    try {
      const command = new GetSecretValueCommand({
        SecretId: secretName,
      });

      const response = await this.client.send(command);
      
      let secretValue;
      if (response.SecretString) {
        try {
          secretValue = JSON.parse(response.SecretString);
        } catch {
          secretValue = response.SecretString;
        }
      } else {
        // Binary secret
        secretValue = Buffer.from(response.SecretBinary).toString('utf-8');
      }

      // Cache the secret
      this.cache.set(secretName, {
        value: secretValue,
        timestamp: Date.now(),
      });

      console.log(`[Secrets] Retrieved secret: ${secretName}`);
      return secretValue;
    } catch (error) {
      console.error(`[Secrets] Failed to get secret ${secretName}:`, error);
      throw error;
    }
  }

  /**
   * Get database credentials
   */
  async getDatabaseCredentials(serviceName) {
    const secretName = `mulla-shop-${process.env.NODE_ENV || 'dev'}/db-${serviceName}-credentials`;
    return this.getSecret(secretName);
  }

  /**
   * Get JWT secret
   */
  async getJWTSecret() {
    const secretName = `mulla-shop-${process.env.NODE_ENV || 'dev'}/jwt-secret`;
    const secret = await this.getSecret(secretName);
    return secret?.JWT_SECRET || process.env.JWT_SECRET;
  }

  /**
   * Get SMTP credentials
   */
  async getSMTPCredentials() {
    const secretName = `mulla-shop-${process.env.NODE_ENV || 'dev'}/smtp-credentials`;
    return this.getSecret(secretName);
  }

  /**
   * Load all secrets and set as environment variables
   */
  async loadSecrets(secretNames) {
    if (!this.enabled) {
      console.log('[Secrets] AWS Secrets Manager disabled');
      return;
    }

    console.log('[Secrets] Loading secrets from AWS Secrets Manager...');

    for (const name of secretNames) {
      try {
        const secret = await this.getSecret(name);
        if (secret && typeof secret === 'object') {
          for (const [key, value] of Object.entries(secret)) {
            process.env[key] = value;
          }
        }
      } catch (error) {
        console.error(`[Secrets] Failed to load ${name}:`, error.message);
      }
    }

    console.log('[Secrets] Secrets loaded successfully');
  }

  /**
   * Clear cached secrets
   */
  clearCache() {
    this.cache.clear();
  }
}

module.exports = new SecretsManager();
