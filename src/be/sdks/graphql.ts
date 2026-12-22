import { AbstractGraphQLClient } from "@/core/sdks/graphql";

import { VAJClient } from "@/be/sdks/vaj";

export class GraphQLClient extends AbstractGraphQLClient {
    protected async findAuthorization(): Promise<string> {
        const vajClient = await VAJClient.withAPIUserAuth();
        return (await vajClient.auth.connect())?.accessToken || "";
    }
}