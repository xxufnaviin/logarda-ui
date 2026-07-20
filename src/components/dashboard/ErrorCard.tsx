import { useState } from 'react'
import type { Log } from '../../types'
import { formatUTC8Full } from '../../utils/dayjs'
import { Modal } from '../common/Modal'

interface ErrorCardProps {
  log: Log
}

interface ParsedExplanation {
  explanation: string
  solution: string | string[] | null
}

function parseExplanation(raw: string): ParsedExplanation {
  try {
    const parsed = JSON.parse(raw)
    if (typeof parsed === 'object' && parsed !== null && 'explanation' in parsed) {
      return {
        explanation: parsed.explanation as string,
        solution: (parsed.solution as string | string[]) ?? null,
      }
    }
  } catch { /* plain string */ }
  return { explanation: raw, solution: null }
}

export function ErrorCard({ log }: ErrorCardProps) {
  const [solutionOpen, setSolutionOpen] = useState(false)

  const { explanation, solution } = log.errorExplained && log.explanation
    ? parseExplanation(log.explanation)
    : { explanation: log.explanation, solution: null }

  const solutionSteps: string[] = Array.isArray(solution)
    ? solution.map((s: string) => s.replace(/^\d+\.\s*/, '').trim())
    : solution
    ? solution.split(/\d+\.\s+/).filter(Boolean).map((s: string) => s.trim())
    : []

  const hasSolution = solutionSteps.length > 0

  return (
    <>
      {/* flex col + h-full so card stretches to match siblings in same row */}
      <div className="bg-white border border-orange-100 rounded-2xl p-4 shadow-card animate-fade-in hover:shadow-elevated transition-shadow duration-150 flex flex-col h-full">

        {/* Top section — grows to fill available space */}
        <div className="flex-1">
          {/* Header row */}
          <div className="flex items-start justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-orange-50 border border-orange-100 text-[10px] font-semibold text-orange-600 uppercase tracking-wide">
                {log.serviceName}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-red-50 border border-red-100 text-[10px] font-medium text-red-600 font-mono">
                {log.errorCode}
              </span>
            </div>
            <span className="text-[10px] text-gray-400 font-mono whitespace-nowrap flex-shrink-0">
              {formatUTC8Full(log.eventTime)}
            </span>
          </div>

          <p className="text-xs font-semibold text-gray-800 mb-1">{log.eventName}</p>

          {log.errorMessage && (
            <p className="text-[11px] text-gray-500 mb-2.5 leading-relaxed line-clamp-2">{log.errorMessage}</p>
          )}

          {/* AI Explanation */}
          {log.errorExplained && explanation && (
            <div className="bg-purple-50 border border-purple-100 rounded-xl p-2.5">
              <p className="text-[9px] font-bold text-purple-500 uppercase tracking-widest mb-1">AI Explanation</p>
              <p className="text-[11px] text-gray-700 leading-relaxed line-clamp-4">{explanation}</p>
            </div>
          )}
        </div>

        {/* View Solution — always pinned at bottom */}
        {hasSolution && (
          <button
            onClick={() => setSolutionOpen(true)}
            className="mt-3 w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border border-purple-200 bg-white hover:bg-purple-50 text-[11px] font-semibold text-purple-600 transition-all flex-shrink-0"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
            </svg>
            View Solution
          </button>
        )}
      </div>

      {/* Solution modal */}
      <Modal open={solutionOpen} onClose={() => setSolutionOpen(false)}>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-100 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900">Suggested Solution</h3>
              <p className="text-xs text-gray-400">{log.serviceName} · {log.errorCode}</p>
            </div>
          </div>

          {explanation && (
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-[11px] text-gray-600 leading-relaxed italic">"{explanation}"</p>
            </div>
          )}

          <div className="space-y-2.5">
            {solutionSteps.map((step, i) => (
              <div key={i} className="flex gap-3">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-purple-100 text-purple-600 text-[10px] font-bold flex items-center justify-center mt-0.5">
                  {i + 1}
                </span>
                <p className="text-xs text-gray-700 leading-relaxed">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </>
  )
}
