import {defineCliConfig} from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: '4s4de1b6',
    dataset: 'production'
  },
  studioHost: 'the-oak-pr',
  deployment: {
    appId: 'r9bgglkqd69a7a809ji4wy5j',
    autoUpdates: true,
  },
})
