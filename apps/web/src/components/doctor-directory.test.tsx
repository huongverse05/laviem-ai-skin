import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Identity, type Routing } from "./doctor-directory";

const render = (item: Routing) => renderToStaticMarkup(<Identity item={item} />);

it("shows a verified badge with only the masked suffix", () => {
  const html = render({ identityVerification: { verified: true, last4: "TEST1234" } });
  expect(html).toContain("verified-cccd");
  expect(html).toContain("****1234");
  expect(html).not.toContain("TEST1234");
});

it.each([false, undefined, "true"])("hides the badge for %s", (verified) => {
  const html = render(verified === undefined ? {} : { identityVerification: { verified: verified as boolean } });
  expect(html).not.toContain("verified-cccd");
  expect(html).toContain("Chưa xác thực CCCD");
});
