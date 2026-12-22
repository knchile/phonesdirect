/** Turns the reason a network gave into something a customer can act on. The original stays visible to staff. */
export function explainFailure(reason: string | null | undefined): string {
  if (!reason) return "";
  if (/low_balance|limit|insufficient|not_allowed/i.test(reason)) return "There may not be enough money in the wallet, or the payment is above the wallet's limit.";
  if (/pin/i.test(reason)) return "The PIN was not entered in time, or was not correct.";
  if (/system|internal|timeout|timed out/i.test(reason)) return "The mobile money network had a problem.";
  return /[_{<]/.test(reason) || reason.length > 120 ? "The mobile money network declined it." : `The network said: ${reason.replace(/\.$/, "")}.`;
}
