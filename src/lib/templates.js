// Built-in prompt templates / quick commands. `text` is the prompt prefix
// inserted into the composer; `labelKey` is the i18n label shown in the menu.
export const PROMPT_TEMPLATES = [
  { id: 'summarize', labelKey: 'tplSummarize', text: 'Summarize the following clearly and concisely:\n\n' },
  { id: 'explain', labelKey: 'tplExplain', text: 'Explain this simply, as if to a beginner:\n\n' },
  { id: 'translate_en', labelKey: 'tplTranslateEn', text: 'Translate the following into English:\n\n' },
  { id: 'translate_ru', labelKey: 'tplTranslateRu', text: 'Translate the following into Russian:\n\n' },
  { id: 'proscons', labelKey: 'tplProsCons', text: 'List the pros and cons of:\n\n' },
  { id: 'improve', labelKey: 'tplImprove', text: 'Improve the writing below (grammar, clarity, tone), keep the meaning:\n\n' },
  { id: 'brainstorm', labelKey: 'tplBrainstorm', text: 'Brainstorm 10 creative ideas for:\n\n' },
  { id: 'shorten', labelKey: 'tplShorten', text: 'Make the following shorter while keeping the key points:\n\n' },
  { id: 'expand', labelKey: 'tplExpand', text: 'Expand on the following with more detail and concrete examples:\n\n' },
  { id: 'keypoints', labelKey: 'tplKeyPoints', text: 'Extract the key points from the following as a short bulleted list:\n\n' },
  { id: 'checklist', labelKey: 'tplChecklist', text: 'Turn the following into a clear, actionable checklist:\n\n' },
  { id: 'formal', labelKey: 'tplFormal', text: 'Rewrite the following in a formal, professional tone:\n\n' },
  { id: 'simple', labelKey: 'tplSimple', text: 'Rewrite the following in simple, plain language anyone can understand:\n\n' },
  { id: 'email', labelKey: 'tplEmail', text: 'Write a polite, well-structured email about:\n\n' },
  { id: 'codeexplain', labelKey: 'tplCodeExplain', text: 'Explain what the following code does, step by step:\n\n' },
  { id: 'steps', labelKey: 'tplSteps', text: 'Give me a step-by-step plan for:\n\n' },
  { id: 'screen2code', labelKey: 'tplScreen2Code', text: 'Recreate the attached screen as a clean, responsive, self-contained HTML file (inline <style>, no external deps). Match layout, spacing and colors so it can be previewed.' },
  { id: 'redesign', labelKey: 'tplRedesign', text: 'Redesign this screen BOLDLY — do NOT reproduce the original. Rethink layout, hierarchy, spacing, typography, depth and color. Reply with ONLY one complete, self-contained ```html version I can preview (no critique, just a one-line intro then the code). Make it clearly better.' },
  { id: 'variants3', labelKey: 'tplVariants3', text: 'Give 3 distinct UI directions (minimal, bold, classic) for this — each as a complete self-contained ```html block.' },
  { id: 'designsys', labelKey: 'tplDesignSys', text: 'Create a design system for this product: color tokens, type scale, spacing scale and core components, as CSS variables with a small example.' },
  { id: 'a11y', labelKey: 'tplA11y', text: 'Audit this UI for accessibility (WCAG 2.2 AA): contrast ratios, focus states, hit areas, semantics. List issues by severity with concrete fixes.' },
  { id: 'mobile', labelKey: 'tplMobile', text: 'Adapt this screen for mobile (responsive). Show the mobile version as a self-contained ```html block.' },
  { id: 'themeswap', labelKey: 'tplThemeSwap', text: 'Provide a polished light theme and dark theme for this UI as CSS variables, with a short example of each.' },
  { id: 'rubric', labelKey: 'tplRubric', text: 'Score this UI 1–10 on hierarchy, spacing, color, typography, consistency and accessibility. Give one concrete fix per category.' },
  { id: 'matchref', labelKey: 'tplMatchRef', text: 'Match the visual style of the attached reference image(s) and apply it to this UI. Show a self-contained ```html block.' }
]

// Filters templates by a slash-command query (matches id / label substring).
export function filterTemplates(query, t) {
  const q = (query || '').trim().toLowerCase()
  if (!q) return PROMPT_TEMPLATES
  return PROMPT_TEMPLATES.filter(
    (tpl) =>
      tpl.id.includes(q) || String(t(tpl.labelKey)).toLowerCase().includes(q)
  )
}
