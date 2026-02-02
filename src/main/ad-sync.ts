/**
 * Active Directory Sync Module
 *
 * This module is prepared for future Microsoft Entra ID integration.
 *
 * To implement Azure AD sync, install @azure/msal-node and configure:
 * - AZURE_TENANT_ID: Your Azure tenant ID
 * - AZURE_CLIENT_ID: Application (client) ID
 * - AZURE_CLIENT_SECRET: Client secret
 */

export interface ADUser {
  sAMAccountName: string;
  givenName: string;
  sn: string;
  title?: string;
  department?: string;
  mail?: string;
}

export interface ADConfig {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  userFilter?: string;
}

/**
 * Sync users from Microsoft Entra ID (Azure AD)
 *
 * This is a placeholder for future implementation using Microsoft Graph API.
 * Install @azure/msal-node and @microsoft/microsoft-graph-client
 */
export async function syncFromAD(_config: ADConfig): Promise<ADUser[]> {
  // TODO: Implement Microsoft Graph API integration
  // 1. Authenticate using MSAL
  // 2. Call Microsoft Graph API to list users
  // 3. Filter by department/group
  // 4. Return mapped users

  console.log('AD Sync is not yet implemented. Configure Microsoft Entra ID credentials.');
  return [];
}

/**
 * Example implementation with Microsoft Graph:
 *
 * import { ConfidentialClientApplication } from '@azure/msal-node';
 * import { Client } from '@microsoft/microsoft-graph-client';
 *
 * const msalConfig = {
 *   auth: {
 *     clientId: config.clientId,
 *     authority: `https://login.microsoftonline.com/${config.tenantId}`,
 *     clientSecret: config.clientSecret,
 *   },
 * };
 *
 * const cca = new ConfidentialClientApplication(msalConfig);
 * const tokenResponse = await cca.acquireTokenByClientCredential({
 *   scopes: ['https://graph.microsoft.com/.default'],
 * });
 *
 * const graphClient = Client.init({
 *   authProvider: (done) => done(null, tokenResponse.accessToken),
 * });
 *
 * const users = await graphClient
 *   .api('/users')
 *   .filter("department eq 'Intensivstation'")
 *   .select('id,givenName,surname,mail,jobTitle,department,userPrincipalName')
 *   .get();
 */
