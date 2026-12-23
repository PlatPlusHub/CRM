import { CircleAlert } from "lucide-react";
import { getFormatter } from "next-intl/server";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getLabels } from "@/lib/company-names";
import { getCustomerCredit } from "@/lib/crm";
import { money } from "./display";

/**
 * Says that the customer is over the credit limit, where more is about to be sold. Shown only to people who may read the
 * company's figures, and never printed: a quotation or a booking paper goes to the customer.
 */
export async function CreditWarning({ customerId, locale }: { customerId: string; locale: string }) {
  const [credit, t, format] = await Promise.all([getCustomerCredit(customerId), getLabels(locale), getFormatter({ locale })]);
  if (!credit?.over_limit) return null;
  const currency = credit.credit_limit_currency_code;
  return (
    <Alert variant="destructive" role="status" data-testid="credit-warning" data-print="hide">
      <CircleAlert aria-hidden />
      <AlertDescription>
        <p>{t("creditOver", { exposure: money(format, credit.exposure, currency) ?? "", limit: money(format, credit.credit_limit_amount, currency) ?? "" })}</p>
        {credit.unconvertible_currencies?.length ? <p>{t("unconvertible", { currencies: credit.unconvertible_currencies.join(", ") })}</p> : null}
      </AlertDescription>
    </Alert>
  );
}
