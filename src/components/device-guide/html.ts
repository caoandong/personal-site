/** text of a guide, which comes as HTML */
export const html = (text: string) => ({
  dangerouslySetInnerHTML: { __html: text },
})
