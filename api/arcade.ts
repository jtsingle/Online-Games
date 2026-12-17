import { createApi } from '../backend/api.ts'
import { production } from '../backend/firebase.ts'
import games from '../dist-api/v1/levels.json' with { type: 'json' }

const handle = createApi(production(games), games, 'https://jtsingle.github.io')
export default { fetch: handle }
