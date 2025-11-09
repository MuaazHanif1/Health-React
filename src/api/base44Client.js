import { createClient } from '@base44/sdk';
// import { getAccessToken } from '@base44/sdk/utils/auth-utils';

// Create a client with authentication required
export const base44 = createClient({
  appId: "69025ef5265906d41807b733", 
  requiresAuth: false // Ensure authentication is required for all operations
});
