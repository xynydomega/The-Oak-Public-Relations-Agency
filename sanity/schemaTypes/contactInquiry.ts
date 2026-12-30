import {defineField, defineType} from 'sanity'

export const contactInquiry = defineType({
  name: 'contactInquiry',
  title: 'Contact Inquiry',
  type: 'document',

  fields: [
    defineField({
      name: 'name',
      title: 'Full Name',
      type: 'string',
      readOnly: true,
      validation: Rule => Rule.required(),
    }),

    defineField({
      name: 'organisation',
      title: 'Organisation',
      type: 'string',
      readOnly: true,
    }),

    defineField({
      name: 'email',
      title: 'Email Address',
      type: 'string',
      readOnly: true,
      validation: Rule => Rule.required().email(),
    }),

    defineField({
      name: 'phone',
      title: 'Phone Number',
      type: 'string',
      readOnly: true,
    }),

    defineField({
      name: 'topic',
      title: 'Topic',
      type: 'string',
      readOnly: true,
    }),

    defineField({
      name: 'message',
      title: 'Message',
      type: 'text',
      rows: 6,
      readOnly: true,
    }),

    defineField({
      name: 'receivedAt',
      title: 'Received At',
      type: 'datetime',
      readOnly: true,
      initialValue: () => new Date().toISOString(),
    }),

    defineField({
      name: 'emailDelivered',
      title: 'Email Notification Sent',
      type: 'boolean',
      readOnly: true,
      initialValue: false,
    }),

    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      initialValue: 'new',
      options: {
        list: [
          {title: 'New', value: 'new'},
          {title: 'In Progress', value: 'in-progress'},
          {title: 'Replied', value: 'replied'},
          {title: 'Archived', value: 'archived'},
        ],
        layout: 'radio',
      },
    }),
  ],

  orderings: [
    {
      title: 'Newest first',
      name: 'newest',
      by: [{field: 'receivedAt', direction: 'desc'}],
    },
  ],

  preview: {
    select: {
      title: 'name',
      subtitle: 'email',
    },
  },
})
