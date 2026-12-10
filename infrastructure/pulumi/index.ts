import * as azure from "@pulumi/azure-native";
import * as pulumi from "@pulumi/pulumi";

/**
 * Ejemplo de infraestructura para la API de checkout.
 *
 * No está conectado al pipeline y no hace falta correrlo: es para ver la
 * forma. `pulumi up` muestra el diff de lo que va a crear antes de tocar
 * Azure, y el estado queda en el backend (Pulumi Cloud o un storage
 * account), así que cualquiera del equipo puede aplicar lo mismo.
 */

const config = new pulumi.Config();
const location = config.get("location") ?? "eastus2";
const image = config.require("image"); // ghcr.io/fsodano/checkout-api:sha

const clientConfig = azure.authorization.getClientConfigOutput();

const resourceGroup = new azure.resources.ResourceGroup("checkout-rg", {
  location,
});

// El registry lo crea el pipeline al hacer push de la imagen. Acá queda
// declarado para que la app tenga permiso de pull.
const registry = new azure.containerregistry.Registry("checkoutacr", {
  resourceGroupName: resourceGroup.name,
  location,
  sku: { name: "Basic" },
  adminUserEnabled: false,
});

const plan = new azure.web.AppServicePlan("checkout-plan", {
  resourceGroupName: resourceGroup.name,
  location,
  sku: { name: "B1", tier: "Basic" },
  kind: "Linux",
  reserved: true,
});

const vault = new azure.keyvault.Vault("checkout-kv", {
  resourceGroupName: resourceGroup.name,
  location,
  properties: {
    tenantId: clientConfig.tenantId,
    sku: { family: "A", name: "standard" },
    // RBAC en vez de access policies: los permisos se dan con roles.
    enableRbacAuthorization: true,
  },
});

const app = new azure.web.WebApp("checkout-api", {
  resourceGroupName: resourceGroup.name,
  location,
  serverFarmId: plan.id,
  httpsOnly: true,
  // La managed identity es la que lee el Key Vault y hace pull del ACR,
  // así no hay credenciales guardadas en la configuración.
  identity: { type: azure.web.ManagedServiceIdentityType.SystemAssigned },
  siteConfig: {
    linuxFxVersion: pulumi.interpolate`DOCKER|${image}`,
    alwaysOn: true,
    healthCheckPath: "/openapi.json",
    appSettings: [
      { name: "WEBSITES_PORT", value: "3000" },
      { name: "AZURE_KEY_VAULT_URI", value: pulumi.interpolate`https://${vault.name}.vault.azure.net/` },
    ],
  },
});

const principalId = app.identity.apply((identity) => identity?.principalId ?? "");

new azure.authorization.RoleAssignment("app-kv-secrets-user", {
  principalId,
  principalType: azure.authorization.PrincipalType.ServicePrincipal,
  roleDefinitionId: "/providers/Microsoft.Authorization/roleDefinitions/4633458b-17de-408a-b874-0445c86b69e6",
  scope: vault.id,
});

new azure.authorization.RoleAssignment("app-acr-pull", {
  principalId,
  principalType: azure.authorization.PrincipalType.ServicePrincipal,
  roleDefinitionId: "/providers/Microsoft.Authorization/roleDefinitions/7f951dda-4ed3-4680-a7ca-43fe172d538d",
  scope: registry.id,
});

export const appUrl = pulumi.interpolate`https://${app.defaultHostName}`;
export const registryLoginServer = registry.loginServer;
