# Tenpi Limits

A ring at the sidebar's foot for each Claude and Codex subscription signed in to Pi: how much of its tightest limit is
used, amber from 70%, red from 90%. Point at one for every limit, when it starts again, the account and the plan.

While an agent runs, the plugin asks Anthropic and OpenAI for the limits, at most every three minutes per account. It
signs that request with what Pi gives an agent for a model request, sends it only to the account's own provider and
never stores it. The percentages, reset times, plan and email are kept on this Pi, for its owners only. With no agent
running, the last numbers stay, with their age.

Neither provider documents these addresses, so a change of theirs can stop the rings. API keys have no such limits and
show no ring.

Adapted from Limits in Oleg Mayhopar's [i-need-to-pi](https://github.com/Mayhopar/i-need-to-pi) (MIT).
