import { supabase } from './supabase'

export async function uploadReceipt(file: File, userId: string, receiptId: string) {
  if (!supabase) throw new Error('Supabase is not configured')
  const path = `${userId}/${receiptId}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`
  const { error } = await supabase.storage.from('loom_receipts').upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type })
  if (error) throw error
  return { path, fileName: file.name, mimeType: file.type, fileSize: file.size }
}

export async function getReceiptUrl(path: string, expiresIn = 3600) {
  if (!supabase) throw new Error('Supabase is not configured')
  const { data, error } = await supabase.storage.from('loom_receipts').createSignedUrl(path, expiresIn)
  if (error) throw error
  return data.signedUrl
}

export async function deleteReceipt(path: string) {
  if (!supabase) throw new Error('Supabase is not configured')
  const { error } = await supabase.storage.from('loom_receipts').remove([path])
  if (error) throw error
}
