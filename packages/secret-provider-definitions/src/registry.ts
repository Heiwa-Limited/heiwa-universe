import { makeSecretProviderDefinitionRegistry } from "@heiwa/secret-provider-core/shared/definition";
import * as OnePassword from "@heiwa/secret-provider-onepassword/shared/definition";

export const builtInSecretProviderDefinitions = makeSecretProviderDefinitionRegistry([
  OnePassword.definition,
]);
