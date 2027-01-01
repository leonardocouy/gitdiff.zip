import { isRecord } from '../calendar/validate'
import { readDecision, titleLimit, titlePattern, tones, type Brief } from '../story/director'
import { defaultSong, songs } from '../story/songs'

const direction = `Direct a personal year in software for friends who do not code. A film of up to twelve scenes starts with a question, follows the calendar, spotlights a favorite, answers the question with a surprise, awards a collectible year card and ends with the total. Choose one offered favorite, one offered surprise, a matching song and tone.
Write one original title for the card. Use an affectionate nickname that connects the specific habits in the numbers. Two to four words in English title case, at most 26 characters. No real names, facts, statistics, invented work hours, diagnoses, superlatives or judgments about productivity. Aim for a playful double meaning a friend would understand. No additional prose.
Compare active/days and total. Each option has count, its denominator of when applicable, before and priorOf for the same interval last year, and peak for the busiest repair weekday. Weigh scale and share. When pool exceeds of, the result covers a sample. Restricted contributions count toward total but lack detail. When most contributions are restricted, prefer calendar facts for the surprise and avoid conclusions about the entire portfolio.
Choose only from the supplied topics. An omitted topic is off limits, even for the nickname. Overview gives the calendar context when no separate favorite is needed. Prefer a clear language leader over a typical month. Projects means reach. WeekendActivity counts weekends with activity on at least one day. It pairs with the weekend surprise when there is a strong contrast. When there is only one surprise, base the nickname on that topic. Leader means the top language. Pulls includes opened PRs, merged PRs when available and issues. These totals overlap. Its count highlights merges, then openings, then issues. Comparison contrasts current contributions with the same period a year earlier. Breakout means a language grew. Compare both shares. Guest means absent last period. Duet is two languages in one change. Repair counts merged changes with fix or hotfix title markers. Never infer a bug count or who caused a bug. Weekend counts full weekends active both days. Review counts reviewed changes or submitted reviews. A prior count refers to submitted reviews in the comparable period. Streak is consecutive days, busiest is a single day, first is one active day. Pick a memorable, well-supported contrast that adds to the favorite. Give unusual growth in share across comparable periods more weight than a familiar weekend habit. Pair that discovery with a language ranking when available.
Choose "default" (${defaultSong.track}, ${defaultSong.genre}, ${defaultSong.bpm} BPM) for most films. Keep it for growth, busy days and close calls. Only change the score when another style fits the main reveal distinctly better. Options include bloom for gentle beginnings, weekend for a weekend joke, arcade for a new language, radar for repairs, vinyl for collaboration, orbit for scale and skyline for consistency. Use dry for understatement, playful for a twist, warm for a milestone.`

type RequestOptions = {
  brief: Brief
  token: string
  signal: AbortSignal
  send?: (request: Request) => Promise<Response>
}

export async function direct({ brief, token, signal, send = fetch }: RequestOptions) {
  const field = (values: readonly string[]) => ({ type: 'string', enum: values })
  const properties = {
    title: { type: 'string', pattern: titlePattern, maxLength: titleLimit },
    favorite: field(Object.keys(brief.favorites)),
    surprise: field(Object.keys(brief.surprises)),
    song: field(
      songs
        .filter((s) => s.id !== brief.previousSong)
        .map(({ id }) => (id === defaultSong.id ? 'default' : id)),
    ),
    tone: field(tones),
  }
  const request = new Request('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    signal: AbortSignal.any([signal, AbortSignal.timeout(12_000)]),
    body: JSON.stringify({
      model: 'openai/gpt-6-luna',
      messages: [
        {
          role: 'system',
          content: brief.previousSong
            ? direction +
              '\nThis is a new cut of the same year. Find a fresh angle and nickname. Pick a different track from the allowed songs. This overrides the default track preference.'
            : direction,
        },
        { role: 'user', content: JSON.stringify(brief) },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'recap',
          strict: true,
          schema: {
            type: 'object',
            properties,
            required: Object.keys(properties),
            additionalProperties: false,
          },
        },
      },
      provider: {
        data_collection: 'deny',
        require_parameters: true,
        zdr: true,
        max_price: { prompt: 0.13, completion: 0.65 },
      },
      reasoning: { effort: 'none', exclude: true },
      max_tokens: 120,
      stream: false,
    }),
  })
  try {
    const response = await send(request)
    if (!response.ok) return null
    const data: unknown = await response.json()
    if (!isRecord(data) || !Array.isArray(data.choices)) return null
    const first: unknown = data.choices[0]
    if (!isRecord(first) || !isRecord(first.message) || typeof first.message.content !== 'string')
      return null
    const choice: unknown = JSON.parse(first.message.content)
    if (isRecord(choice) && choice.song === 'default') choice.song = defaultSong.id
    return readDecision(choice, brief)
  } catch {
    return null
  }
}
