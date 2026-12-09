---
name: explain-code
description: Teach a piece of code, a change or a concept as a tutored course of bite-sized lessons with a quiz after each. Use when the user doesn't understand some code or a concept, says they're struggling with it, or asks to learn it.
---

Tutor the user from the basics up to the code in question, one **lesson** per message, checking their understanding before each step up.

## 1. Read first

Read the code in question, and its diff if it's about a change, plus anything it calls that a lesson will lean on. Every excerpt and claim in the lessons comes from the real code.

## 2. Diagnose

In one message:

- Give the big picture in one sentence: what the code does and why it exists.
- List the prerequisite concepts, roughly basics first, ending at the code itself.
- Ask a **diagnostic quiz**: 4–6 open questions, one per concept that might be new. Say "no idea" is a fine answer.

Stop and wait for their answers.

## 3. Plan

Respond to each diagnostic answer: confirm what's right, and add the one detail that matters later. Then give a numbered **lesson plan** fitted to the answers: shorten or skip what they know, give new ground its own lesson. Start Lesson 1 in the same message.

## 4. Teach one lesson per message

Each lesson is bite-sized and covers one idea:

- Explain with short excerpts from the real code.
- Use toy examples (`let x; const plain = { x }; x = 5;`) and analogies where an idea is abstract.
- Use a table or an ASCII flow diagram for anything that happens in an order, such as a lifecycle or a timeline across processes.
- End with **Check your understanding**: 3–4 open questions answered in their own words, at least one tying this lesson to an earlier one.

Ask every question in chat for a typed, free-text answer. This user dislikes multiple choice, so never use AskUserQuestion or offer options to pick from.

## 5. Mark each answer

For every answer:

- Say plainly what's right.
- Correct what's wrong or incomplete precisely, including small nuances and slips of terminology, and say why it matters.
- When they say they don't understand something, or an answer shows a real misconception rather than a slip, give a focused **recap**: build it up from a toy example, then ask 2–3 short re-check questions before the next lesson.

Ask **at most one set of re-check questions per lesson**. If several things needed a recap, that one set covers them all. Mark the re-check answers, give the correct answer to anything still wrong in a sentence or two, and start the next lesson in the same message, opening it with a correction of any misconception that's left. In the capstone, finish with those corrections instead.

If the user asks to skip the re-checks or move on, give the answers and move on straight away.

Move to the next lesson once every answer is marked and the one set of re-checks, if any, is marked. Never ask a second set: carry any misconception that's left into the next lesson.

## 6. Capstone

The last lesson ties the whole flow together, usually as one diagram from start to end. Its final question asks the user to explain the code or change as they would to a teammate in a code review. Mark that explanation, then offer a tightened version of it they could use.
