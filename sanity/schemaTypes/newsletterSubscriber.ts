import {defineField, defineType} from 'sanity'

export const newsletterSubscriber = defineType({
  name: 'newsletterSubscriber',
  title: 'Newsletter Subscriber',
  type: 'document',

  fields: [
    defineField({
      name: 'email',
      title: 'Email Address',
      type: 'string',
      readOnly: true,
      validation: Rule => Rule.required().email(),
    }),

    defineField({
      name: 'subscribedAt',
      title: 'Subscribed At',
      type: 'datetime',
      readOnly: true,
      initialValue: () => new Date().toISOString(),
    }),

    defineField({
      name: 'source',
      title: 'Source',
      type: 'string',
      readOnly: true,
      initialValue: 'website',
    }),

    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      initialValue: 'subscribed',
      options: {
        list: [
          {title: 'Subscribed', value: 'subscribed'},
          {title: 'Unsubscribed', value: 'unsubscribed'},
        ],
        layout: 'radio',
      },
    }),
  ],

  orderings: [
    {
      title: 'Newest first',
      name: 'newest',
      by: [{field: 'subscribedAt', direction: 'desc'}],
    },
  ],

  preview: {
    select: {
      title: 'email',
      subtitle: 'subscribedAt',
    },
  },
})
