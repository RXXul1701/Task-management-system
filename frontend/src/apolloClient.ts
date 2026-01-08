import { ApolloClient, InMemoryCache, createHttpLink } from "@apollo/client";
import { setContext } from "@apollo/client/link/context";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/graphql";
const ORGANIZATION_SLUG = import.meta.env.VITE_ORG_SLUG || "demo-org";

const httpLink = createHttpLink({
  uri: API_URL,
});

const orgLink = setContext((_, { headers }) => ({
  headers: {
    ...headers,
    "x-organization-slug": ORGANIZATION_SLUG,
  },
}));

export const client = new ApolloClient({
  link: orgLink.concat(httpLink),
  cache: new InMemoryCache({
    typePolicies: {
      Project: {
        keyFields: ["id"],
      },
      Task: { keyFields: ["id"] },
      TaskComment: { keyFields: ["id"] },
    },
  }),
});
