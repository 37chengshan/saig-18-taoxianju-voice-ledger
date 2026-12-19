import { z } from 'zod'

export const label = '语音入账与备料测算'

export const schema = z.object({
  action: z.enum(['record_entries', 'update_prep']).describe('入账或更新备料条件'),
  utterance: z.string().max(300).optional().describe('店主原话口述'),
  parsedEntries: z
    .array(
      z.object({
        entry_type: z.enum(['income', 'expense']),
        category: z.string().max(24),
        item_name: z.string().max(24),
        quantity: z.number().positive(),
        unit: z.string().max(8),
        amount_yuan: z.number().positive(),
      }),
    )
    .max(8)
    .optional()
    .describe('拆解后的结构化账目分录'),
  tomorrowWeather: z.enum(['晴', '多云', '降温', '小雨', '大雨']).optional(),
  tomorrowWeekend: z.boolean().optional(),
  summaryNote: z.string().max(160).describe('右侧账本顶栏回执说明'),
})

export const instruction =
  '当店主口述一笔或多笔卖面营收、进货杂费支出，或询问特定天气与周末的备料建议时，调用本工具将拆解好的分录与天气参数同步到右侧账本与备料台。'
