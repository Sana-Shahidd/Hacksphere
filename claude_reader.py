"""Claude provider for the message reader, via the official Anthropic SDK.

Only imported when Claude is picked and ANTHROPIC_API_KEY is set. Install once:  pip install anthropic
"""
import anthropic


def read(system_prompt, user, model, timeout):
    """One Messages API call. Returns (text, model that answered, usage dict in the trace's shape)."""
    client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY from the environment
    try:
        response = client.with_options(timeout=timeout).beta.messages.create(
            model=model,
            max_tokens=16000,
            system=system_prompt,
            messages=[{"role": "user", "content": user}],
            # If a safety classifier declines, the API re-runs the request on a fallback model in the same call.
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
        )
    except anthropic.AuthenticationError:
        raise RuntimeError("Claude rejected the API key (ANTHROPIC_API_KEY).")
    except anthropic.NotFoundError:
        raise RuntimeError(f"Claude model '{model}' was not found. Check CLAUDE_MODEL.")
    except anthropic.RateLimitError:
        raise RuntimeError("Claude rate limit reached. Try again shortly.")
    except anthropic.APIStatusError as e:
        raise RuntimeError(f"Claude API error {e.status_code}: {e.message}")
    except anthropic.APIConnectionError:
        raise RuntimeError("Could not reach the Claude API (network error).")

    if response.stop_reason == "refusal":
        category = response.stop_details.category if response.stop_details else None
        raise RuntimeError(f"Claude declined this request (category: {category}).")
    text = "".join(b.text for b in response.content if b.type == "text")
    u = response.usage
    usage = {"prompt_tokens": u.input_tokens, "completion_tokens": u.output_tokens,
             "total_tokens": u.input_tokens + u.output_tokens}
    return text, response.model, usage
