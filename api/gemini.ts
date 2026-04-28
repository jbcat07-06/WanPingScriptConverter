import type { VercelRequest, VercelResponse } from '@vercel/node'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' })
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GOOGLE_API_KEY || ''
    if (!apiKey) return res.status(500).json({ error: 'Server missing GEMINI_API_KEY' })

    const { systemPrompt = '', taskInstruction = '', dataInput = '', jsonMode = false } = req.body || {}

    let finalUserPrompt = `=== 任务指令 (Task Instructions) ===\n${taskInstruction}\n\n=== 输入数据 (Input Data) ===\n${dataInput}`
    if (jsonMode) {
      finalUserPrompt += `\n\n=== 输出格式 (Strict Format) ===\n只返回纯JSON，不能有任何说明或前后缀；必须以 { 开始并以 } 结束。如无法满足，返回 {}。`
    }
    const model = 'gemini-2.5-pro'
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`

    const body: any = {
      contents: [{ parts: [{ text: finalUserPrompt }] }],
      systemInstruction: { parts: [{ text: systemPrompt }] }
    }
    if (jsonMode) {
      body.generationConfig = { response_mime_type: 'application/json' }
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })

    const data = await response.json()
    if (!response.ok) {
      const msg = data?.error?.message || 'Unknown error'
      return res.status(response.status).json({ error: msg, raw: data })
    }

    let text = data.candidates?.[0]?.content?.parts?.[0]?.text
    if (!text) {
      const parts = data.candidates?.[0]?.content?.parts || []
      const texts = parts.map((p: any) => p?.text).filter(Boolean)
      text = texts.join('\n').trim()
    }

    if (!text) return res.status(500).json({ error: 'Empty content', raw: data })

    if (jsonMode) {
      const tryExtractJson = (s: string) => {
        const cleaned = s.replace(/```json/gi, '').replace(/```/g, '').trim()
        try { return JSON.parse(cleaned) } catch {}
        // try object block
        const firstBrace = cleaned.indexOf('{')
        const lastBrace = cleaned.lastIndexOf('}')
        if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
          const block = cleaned.substring(firstBrace, lastBrace + 1)
          try { return JSON.parse(block) } catch {}
        }
        // try array block
        const firstBracket = cleaned.indexOf('[')
        const lastBracket = cleaned.lastIndexOf(']')
        if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
          const block = cleaned.substring(firstBracket, lastBracket + 1)
          try { return JSON.parse(block) } catch {}
        }
        return null
      }

      const parsed = tryExtractJson(String(text))
      if (parsed !== null) return res.status(200).json({ json: parsed, raw: data })
      return res.status(500).json({ error: 'JSON parse failed: output not pure JSON', raw: data, text })
    }

    return res.status(200).json({ text, raw: data })
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || String(e) })
  }
}
