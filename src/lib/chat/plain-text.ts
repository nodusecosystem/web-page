/** Quita el markdown básico que a veces escribe el modelo (negritas, títulos): los chats muestran texto plano. */
export const plainText = (text: string): string =>
  text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
