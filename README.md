# AI Test Case Generator

> An AI-powered tool that generates structured QA test cases (Positive, Negative, Edge Case) from a plain-English feature description. Built with vanilla HTML/CSS/JavaScript and the Google Gemini API.

**Live Demo:** [Add URL after deploying]
**Author:** [Himanshu Kala](https://himanshukala.co.in/) — AI QA Engineer

---

## What it does

Describe any software feature in plain English (e.g. *"Login page with email and password"*) and the app calls Google's Gemini model to generate a configurable set of executable test cases. Output can be viewed as formatted cards, JSON, or a Markdown table — and exported as JSON or CSV for direct use in test management tools.

## Why I built it

As an AI QA Engineer, I spend a large part of my day designing test cases and evaluating LLM outputs. This project flips that workflow: instead of *testing* AI, I built an AI tool that *helps* QA engineers write better test cases faster. It demonstrates:

- **Prompt engineering** — designing structured prompts that return reliable JSON
- **LLM output validation** — parsing, error handling, and graceful fallbacks
- **QA-focused tooling** — building something I'd actually use at work
- **End-to-end product thinking** — UI design, API integration, deployment

## Tech Stack

- **HTML / CSS / Vanilla JavaScript** — no frameworks, no build step
- **Google Gemini 2.0 Flash** — fast, generous free tier, strong structured output
- Hosted on **GitHub Pages**

## Features

- 4-step guided UI: Feature → Types → Count → Format
- Quick-fill examples (Login, Cart, Registration, Search)
- Configurable test count (3–15) and types (Positive / Negative / Edge Case)
- Three output formats: Formatted Cards, JSON, Markdown Table
- One-click export to JSON or CSV
- Dark cyan terminal aesthetic matching my [portfolio](https://himanshukala.co.in/)
- API key stored only in browser session (never sent anywhere except Google)

## Local Setup

No build step required. Just open `index.html` in a browser:

```bash
git clone https://github.com/Hkala402/ai-test-case-generator.git
cd ai-test-case-generator
# Open index.html in your browser
```

Then paste your free Gemini API key (get one at [aistudio.google.com/apikey](https://aistudio.google.com/apikey)) into the input field.

## Project Structure

```
ai-test-case-generator/
├── index.html      # Markup
├── style.css       # Cyan dark theme matching portfolio
├── script.js       # Generator logic + Gemini API integration
└── README.md
```

## Prompt Engineering Notes

The core prompt (in `script.js → buildPrompt()`) is designed to:

1. Set a clear role (*"senior QA engineer"*) to anchor model behavior
2. Specify exact count and allowed types to constrain output
3. Demand a strict JSON schema with no markdown wrapping
4. Reject duplicates and trivial variations explicitly

Output is parsed defensively — markdown code fences are stripped before `JSON.parse()`, and parse failures show a clear error message.

## License

MIT
