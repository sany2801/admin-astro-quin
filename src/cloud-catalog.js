import { createClient } from '@supabase/supabase-js'

export const cloudMode = import.meta.env.MODE === 'cloud'
let client
export function cloudClient() {
  client ||= createClient('https://htstqcoganpruywmpeyh.supabase.co', 'sb_publishable_Ww9Op9fPmjpokcK04kw9vg_ZSSZZ-LL')
  return client
}
export async function cloudRequest(method, content) {
  const table = cloudClient().from('catalogs')
  if (method === 'GET') {
    const { data, error } = await table.select('content').eq('id', 'main').single()
    if (error || !data?.content) throw new Error('Облачный каталог пока недоступен.')
    return data.content
  }
  const { data, error } = await table.update({ content }).eq('id', 'main').select('content').single()
  if (error || !data?.content) throw new Error('Не удалось сохранить облачный каталог.')
  return data.content
}
