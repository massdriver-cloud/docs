MASS?=mass

all: sync-cli-docs sync-gql-docs sync-stash-keys

.PHONY: sync-gql-docs
sync-gql-docs: # Generate GraphQL docs from remote schema
	rm -rf ./docs/api/graphql/operations ./docs/api/graphql/types ./docs/api/graphql/deprecated
	curl -fsS https://api.massdriver.cloud/graphql/v2/schema.graphql -o ./schema/schema.graphql
	yarn gen:graphql
	# graphql-markdown writes CRLF in directive locations.
	find ./docs/api/graphql -name '*.mdx' -exec perl -pi -e 's/\r$$//' {} +

.PHONY: sync-stash-keys
sync-stash-keys: # Generate the stash key reference from the remote widget catalog
	curl -fsS https://api.massdriver.cloud/json-schemas/stash/widget-catalog.json -o ./schema/widget-catalog.json
	yarn gen:stash-keys

.PHONY: yarn
yarn:
	docker run --rm -it -v ${PWD}:/app -w /app -p 3001:3000 node:20-alpine3.22 yarn install

.PHONY: build
build:
	docker run --rm -it -v ${PWD}:/app -w /app -p 3001:3000 node:20-alpine3.22 yarn build

.PHONY: dev
dev:
	docker run --rm -it -v ${PWD}:/app -w /app -p 3001:3000 node:20-alpine3.22 yarn start

.PHONY: sync-cli-docs
sync-cli-docs: # Generate CLI docs with the mass binary in MASS
	rm -rf ./docs/reference/cli/commands/
	${MASS} docs -d ./docs/reference/cli/commands
