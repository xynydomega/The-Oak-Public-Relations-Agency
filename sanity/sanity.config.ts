import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes} from './schemaTypes'

export default defineConfig({
  name: 'default',
  title: 'The Oak Public Relations Agency',

  projectId: '4s4de1b6',
  dataset: 'production',

  plugins: [
    structureTool({
      structure: S =>
        S.list()
          .title('Content')
          .items([
            S.listItem()
              .title('Contact Inquiries')
              .child(S.documentTypeList('contactInquiry').title('Contact Inquiries')),
            S.listItem()
              .title('Newsletter Subscribers')
              .child(S.documentTypeList('newsletterSubscriber').title('Newsletter Subscribers')),
            S.divider(),
            ...S.documentTypeListItems().filter(
              listItem =>
                !['contactInquiry', 'newsletterSubscriber'].includes(listItem.getId() ?? '')
            ),
          ]),
    }),
    visionTool(),
  ],

  schema: {
    types: schemaTypes,
  },
})
