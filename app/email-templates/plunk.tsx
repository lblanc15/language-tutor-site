import { Html, Head, Body, Container, Text, Heading, Hr, Link, Section, Row, Column } from "@react-email/components";

interface ContactEmailProps {
  name: string;
  email: string;
  message: string;
}

export function ContactAdminEmail({ name, email, message, adminUrl }: ContactEmailProps & { adminUrl: string }) {
  return (
    <Html>
      <Head />
      <Body style={{ fontFamily: "sans-serif", backgroundColor: "#f4f4f4", padding: "20px" }}>
        <Container style={{ backgroundColor: "#ffffff", padding: "24px", borderRadius: "8px" }}>
          <Heading style={{ fontSize: "20px", marginBottom: "16px" }}>New Contact Inquiry</Heading>
          <Text><strong>From:</strong> {name} ({email})</Text>
          <Hr style={{ borderColor: "#e6e6e6", margin: "16px 0" }} />
          <Text style={{ fontWeight: "bold" }}>Message:</Text>
          <Text style={{ whiteSpace: "pre-wrap", color: "#333" }}>{message}</Text>
          <Link href={adminUrl} style={{ color: "#1e3a8a", fontWeight: "bold" }}>
            View this inquiry in the admin area
          </Link>
        </Container>
      </Body>
    </Html>
  );
}

export function ContactConfirmationEmail({ name }: Pick<ContactEmailProps, "name">) {
  return (
    <Html>
      <Head />
      <Body style={{ fontFamily: "sans-serif", backgroundColor: "#f4f4f4", padding: "20px" }}>
        <Container style={{ backgroundColor: "#ffffff", padding: "24px", borderRadius: "8px" }}>
          <Heading style={{ fontSize: "20px", marginBottom: "16px" }}>We received your inquiry</Heading>
          <Text>Hi {name},</Text>
          <Text>
            Thank you for contacting Academia de Espanol Rico. We received your inquiry and will respond as soon as possible.
          </Text>
          <Text>We appreciate your interest and look forward to speaking with you.</Text>
          <Text>Academia de Espanol Rico</Text>
        </Container>
      </Body>
    </Html>
  );
}

export function ContactReplyEmail({ name, message }: Pick<ContactEmailProps, "name" | "message">) {
  return (
    <Html>
      <Head />
      <Body style={{ fontFamily: "sans-serif", backgroundColor: "#f4f4f4", padding: "20px" }}>
        <Container style={{ backgroundColor: "#ffffff", padding: "24px", borderRadius: "8px" }}>
          <Heading style={{ fontSize: "20px", marginBottom: "16px" }}>A reply to your inquiry</Heading>
          <Text>Hi {name},</Text>
          <Text style={{ whiteSpace: "pre-wrap", color: "#333" }}>{message}</Text>
          <Text>Academia de Espanol Rico</Text>
        </Container>
      </Body>
    </Html>
  );
}

interface EnrollmentPaymentEmailProps {
  firstName: string;
  referenceId: string;
  batchName: string;
  schedule: string;
  tuitionPlan: string;
  tuitionRateFormatted: string;
  paymentMethod: string;
  paymentUrl: string;
  paymentStageLabel?: string;
  paymentDeadlineText?: string;
}

export function EnrollmentPaymentEmail({
  firstName,
  referenceId,
  batchName,
  schedule,
  tuitionPlan,
  tuitionRateFormatted,
  paymentMethod,
  paymentUrl,
  paymentStageLabel,
  paymentDeadlineText,
}: EnrollmentPaymentEmailProps) {
  return (
    <Html>
      <Head />
      <Body style={{ fontFamily: "sans-serif", backgroundColor: "#faf8ff", padding: "24px", color: "#0f172a" }}>
        <Container style={{ backgroundColor: "#ffffff", padding: "28px", borderRadius: "12px", border: "1px solid #e2e8f0", maxWidth: "560px" }}>
          <Text style={{ fontSize: "11px", fontWeight: "bold", letterSpacing: "0.08em", textTransform: "uppercase", color: "#991b1b", margin: "0 0 8px" }}>
            Academia de Español Rico
          </Text>
          <Heading style={{ fontSize: "22px", lineHeight: "1.3", color: "#172554", margin: "0 0 16px" }}>
            {paymentStageLabel ? `Complete Your ${paymentStageLabel}` : "Complete Your Tuition Payment"}
          </Heading>
          <Text style={{ fontSize: "14px", lineHeight: "1.6", color: "#334155" }}>
            Hi {firstName},
          </Text>
          <Text style={{ fontSize: "14px", lineHeight: "1.6", color: "#334155" }}>
            {paymentStageLabel
              ? `Here are your payment details and secure QR payment link for your ${paymentStageLabel.toLowerCase()}.`
              : "Thank you for submitting your enrollment request! Below are your enrollment details and your secure payment link."}
          </Text>

          <Section style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "16px", margin: "16px 0" }}>
            <Text style={{ fontSize: "13px", margin: "0 0 6px", color: "#334155" }}>
              <strong>Batch:</strong> {batchName}
            </Text>
            <Text style={{ fontSize: "13px", margin: "0 0 6px", color: "#334155" }}>
              <strong>Schedule:</strong> {schedule}
            </Text>
            <Text style={{ fontSize: "13px", margin: "0 0 6px", color: "#334155" }}>
              <strong>Tuition Plan:</strong> {tuitionPlan}
            </Text>
            <Text style={{ fontSize: "13px", margin: "0 0 6px", color: "#334155" }}>
              <strong>{paymentStageLabel ? `${paymentStageLabel} Amount:` : "Amount Due:"}</strong> {tuitionRateFormatted}
            </Text>
            <Text style={{ fontSize: "13px", margin: "0", color: "#334155" }}>
              <strong>Payment Method:</strong> {paymentMethod}
            </Text>
            {paymentDeadlineText && (
              <Text style={{ fontSize: "13px", margin: "6px 0 0", color: "#991b1b" }}>
                <strong>Payment Deadline:</strong> {paymentDeadlineText}
              </Text>
            )}
          </Section>

          <Section style={{ backgroundColor: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px", padding: "14px 16px", margin: "16px 0" }}>
            <Text style={{ fontSize: "11px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.05em", color: "#991b1b", margin: "0 0 4px" }}>
              Enrollment Reference Number (Required for Verification)
            </Text>
            <Text style={{ fontSize: "14px", fontFamily: "monospace", fontWeight: "bold", color: "#172554", margin: "0" }}>
              {referenceId}
            </Text>
          </Section>

          <Section style={{ textAlign: "center", margin: "24px 0" }}>
            <Link
              href={paymentUrl}
              style={{
                display: "inline-block",
                backgroundColor: "#991b1b",
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: "bold",
                textDecoration: "none",
                padding: "12px 24px",
                borderRadius: "8px",
              }}
            >
              View Payment QR &amp; Instructions
            </Link>
          </Section>

          <Hr style={{ borderColor: "#e2e8f0", margin: "20px 0" }} />

          <Text style={{ fontSize: "13px", lineHeight: "1.6", color: "#334155" }}>
            <strong>Next step:</strong> After completing your transfer via {paymentMethod}, please <strong>reply directly to this email</strong> with a screenshot of your payment receipt and your Reference Number above so our team can verify your payment and confirm your seat.
          </Text>
          <Text style={{ fontSize: "13px", color: "#64748b", marginTop: "20px" }}>
            Academia de Español Rico
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

EnrollmentPaymentEmail.PreviewProps = {
  firstName: "Maria",
  referenceId: "cdadfb95-1917-44b2-8e61-96c5be265472",
  batchName: "Batch 12 (January 2027)",
  schedule: "Morning Class — Mon, Wed, Fri · 9:00 AM - 10:30 AM",
  tuitionPlan: "Full Payment",
  tuitionRateFormatted: "₱4,500",
  paymentMethod: "GCash",
  paymentUrl: "http://localhost:3000/enrollment/pay/cdadfb95-1917-44b2-8e61-96c5be265472",
} satisfies EnrollmentPaymentEmailProps;

interface InstallmentScheduleItem {
  label: string;
  amountFormatted: string;
  dueSession: number | null;
}

interface EnrollmentAcknowledgmentEmailProps {
  firstName: string;
  fullName: string;
  batchName: string;
  schedule: string;
  batchStartDate?: string;
  tuitionPlan: string;
  paymentMethod: string;
  totalRateFormatted: string;
  tuitionRateFormatted: string;
  downPaymentFormatted?: string;
  installmentSchedule?: InstallmentScheduleItem[];
  paymentUrl: string;
  paymentDeadlineText?: string;
}

export function EnrollmentAcknowledgmentEmail({
  firstName,
  fullName,
  batchName,
  schedule,
  batchStartDate,
  tuitionPlan,
  paymentMethod,
  totalRateFormatted,
  tuitionRateFormatted,
  downPaymentFormatted,
  installmentSchedule,
  paymentUrl,
  paymentDeadlineText,
}: EnrollmentAcknowledgmentEmailProps) {
  const isInstallment = Boolean(installmentSchedule && installmentSchedule.length > 0);

  return (
    <Html>
      <Head />
      <Body style={{ fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif", backgroundColor: "#f1f5f9", padding: "24px 12px", color: "#0f172a", margin: "0" }}>
        <Container style={{ backgroundColor: "#ffffff", borderRadius: "12px", overflow: "hidden", maxWidth: "560px", border: "1px solid #e2e8f0" }}>
          {/* Crimson Hero Banner */}
          <Section style={{ backgroundColor: "#991b1b", padding: "20px 28px 28px", textAlign: "center" }}>
            <Text style={{ fontSize: "12px", color: "#fee2e2", margin: "0 0 2px", letterSpacing: "0.02em" }}>
              Academia de Español
            </Text>
            <Text style={{ fontSize: "22px", fontWeight: "bold", color: "#ffffff", margin: "0 0 16px", letterSpacing: "0.08em" }}>
              RICO
            </Text>
            <Hr style={{ borderColor: "rgba(255, 255, 255, 0.22)", margin: "0 0 22px" }} />
            <table role="presentation" style={{ margin: "0 auto 14px", borderCollapse: "collapse" }}>
              <tbody>
                <tr>
                  <td
                    style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "9999px",
                      backgroundColor: "#ffffff",
                      color: "#991b1b",
                      fontSize: "20px",
                      fontWeight: "bold",
                      textAlign: "center",
                      verticalAlign: "middle",
                      lineHeight: "40px",
                    }}
                  >
                    ✓
                  </td>
                </tr>
              </tbody>
            </table>
            <Text style={{ fontSize: "11px", fontWeight: "bold", letterSpacing: "0.1em", textTransform: "uppercase", color: "#fecaca", margin: "0 0 6px" }}>
              {batchName}
            </Text>
            <Heading style={{ fontSize: "26px", fontWeight: "bold", lineHeight: "1.2", color: "#ffffff", margin: "0 0 8px" }}>
              Registration received.
            </Heading>
            <Text style={{ fontSize: "13px", color: "#fee2e2", margin: "0" }}>
              Your Spanish journey starts here.
            </Text>
          </Section>

          {/* Main Content */}
          <Section style={{ padding: "28px 28px 24px" }}>
            <Text style={{ fontSize: "16px", fontWeight: "bold", color: "#0f172a", margin: "0 0 12px" }}>
              ¡Hola, {firstName}!
            </Text>
            <Text style={{ fontSize: "14px", lineHeight: "1.6", color: "#475569", margin: "0 0 20px" }}>
              Thank you for choosing Academia de Español Rico. We&apos;ve received your registration for our Spanish Foundations Course. Complete your payment to secure your slot.
            </Text>

            {/* Course & Registration Summary Card */}
            <Section style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "18px 20px", margin: "0 0 24px" }}>
              <Text style={{ fontSize: "10px", fontWeight: "bold", letterSpacing: "0.08em", textTransform: "uppercase", color: "#64748b", margin: "0 0 4px" }}>
                Your Course
              </Text>
              <Text style={{ fontSize: "17px", fontWeight: "bold", color: "#0f172a", margin: "0 0 4px" }}>
                Spanish Foundations
              </Text>
              <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 14px" }}>
                60 hours of live, instructor-led Spanish classes
              </Text>
              <Hr style={{ borderColor: "#e2e8f0", margin: "0 0 14px" }} />
              <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>
                Student Name
              </Text>
              <Text style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a", margin: "0 0 10px" }}>
                {fullName}
              </Text>
              <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>
                Selected schedule
              </Text>
              <Text style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a", margin: "0 0 10px" }}>
                {schedule}
              </Text>
              {batchStartDate && (
                <>
                  <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>
                    Batch start date
                  </Text>
                  <Text style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a", margin: "0 0 10px" }}>
                    {batchStartDate}
                  </Text>
                </>
              )}
              <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>
                Preferred payment method
              </Text>
              <Text style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a", margin: "0" }}>
                {paymentMethod}
              </Text>
            </Section>

            {/* Complete Your Enrollment / Payment Section */}
            <Heading as="h2" style={{ fontSize: "18px", fontWeight: "bold", color: "#0f172a", margin: "0 0 4px" }}>
              Complete your enrollment.
            </Heading>
            <Text style={{ fontSize: "13px", color: "#64748b", margin: "0 0 14px" }}>
              Review your selected payment plan and proceed to your designated payment page.
            </Text>

            <Section style={{ backgroundColor: "#fef2f2", border: "1px solid #fecaca", borderRadius: "10px", padding: "16px 18px", margin: "0 0 18px" }}>
              <Row>
                <Column style={{ verticalAlign: "top" }}>
                  <Text style={{ fontSize: "14px", fontWeight: "bold", color: "#991b1b", margin: "0 0 4px" }}>
                    {tuitionPlan}
                  </Text>
                  <Text style={{ fontSize: "12px", color: "#64748b", margin: "0" }}>
                    {isInstallment ? `Amount due now: ${tuitionRateFormatted}` : "One-time payment"}
                  </Text>
                </Column>
                <Column align="right" style={{ verticalAlign: "top" }}>
                  <Text style={{ fontSize: "18px", fontWeight: "bold", color: "#991b1b", margin: "0" }}>
                    {totalRateFormatted}
                  </Text>
                </Column>
              </Row>

              {isInstallment && (
                <>
                  <Hr style={{ borderColor: "#fecaca", margin: "12px 0" }} />
                  {downPaymentFormatted && (
                    <Text style={{ fontSize: "13px", lineHeight: "1.6", color: "#334155", margin: "0 0 4px" }}>
                      <strong>{downPaymentFormatted}</strong> down payment to secure your slot
                    </Text>
                  )}
                  {installmentSchedule!.map((item, idx) => (
                    <Text
                      key={item.label}
                      style={{
                        fontSize: "13px",
                        lineHeight: "1.6",
                        color: "#334155",
                        margin: idx === installmentSchedule!.length - 1 ? "0" : "0 0 4px",
                      }}
                    >
                      <strong>{item.amountFormatted}</strong>{" "}
                      {item.dueSession !== null
                        ? `on or before Session ${item.dueSession}`
                        : `(${item.label})`}
                    </Text>
                  ))}
                </>
              )}
            </Section>

            <Section style={{ textAlign: "center", margin: "0 0 24px" }}>
              <Text style={{ fontSize: "13px", lineHeight: "1.5", color: "#475569", margin: "0 0 12px" }}>
                Use the button below to view your payment details and submit your payment:
              </Text>
              <Link
                href={paymentUrl}
                style={{
                  display: "inline-block",
                  backgroundColor: "#991b1b",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontWeight: "bold",
                  textDecoration: "none",
                  padding: "12px 26px",
                  borderRadius: "8px",
                }}
              >
                Proceed to Payment Page
              </Link>
            </Section>

            {/* Status Callout */}
            <Section style={{ backgroundColor: "#f8fafc", borderLeft: "3px solid #991b1b", borderRadius: "0 8px 8px 0", padding: "12px 16px", margin: "0 0 20px" }}>
              <Text style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a", margin: "0 0 4px" }}>
                Registration status: Awaiting payment.
              </Text>
              <Text style={{ fontSize: "12px", lineHeight: "1.5", color: "#475569", margin: "0" }}>
                {paymentDeadlineText
                  ? `Please complete your payment on or before ${paymentDeadlineText} to hold your slot. Unpaid reservations expire automatically after this deadline.`
                  : "Your slot is secured only after payment verification and official enrollment confirmation."}
              </Text>
            </Section>

            <Text style={{ fontSize: "13px", lineHeight: "1.6", color: "#475569", margin: "0 0 16px" }}>
              Have questions? Simply reply to this email. We&apos;re happy to help.
            </Text>

            <Text style={{ fontSize: "14px", fontWeight: "bold", color: "#0f172a", margin: "0 0 2px" }}>
              ¡Hasta pronto!
            </Text>
            <Text style={{ fontSize: "13px", color: "#64748b", margin: "0" }}>
              AER Admissions Team
            </Text>
          </Section>

          {/* Footer */}
          <Section style={{ backgroundColor: "#f8fafc", borderTop: "1px solid #e2e8f0", padding: "20px 28px", textAlign: "center" }}>
            <Text style={{ fontSize: "14px", fontWeight: "bold", color: "#0f172a", margin: "0 0 6px" }}>
              Your Spanish.{" "}
              <span style={{ color: "#991b1b" }}>Starts here.</span>
            </Text>
            <Text style={{ fontSize: "12px", margin: "0 0 4px" }}>
              <Link href="https://www.ricospanishacademy.com" style={{ color: "#991b1b", textDecoration: "underline" }}>
                ricospanishacademy.com
              </Link>
            </Text>
            <Text style={{ fontSize: "11px", color: "#64748b", margin: "0" }}>
              Academia de Español Rico · Admissions
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

EnrollmentAcknowledgmentEmail.PreviewProps = {
  firstName: "Alex",
  fullName: "Alex Rivera",
  batchName: "LA ALEGRÍA · BATCH 2",
  schedule: "Tuesday & Thursday · 6–8 PM PHT",
  batchStartDate: "January 18, 2027",
  tuitionPlan: "Installment plan",
  paymentMethod: "GCash",
  totalRateFormatted: "₱7,499",
  tuitionRateFormatted: "₱2,499",
  downPaymentFormatted: "₱2,499",
  installmentSchedule: [
    { label: "Payment 1 of 2", amountFormatted: "₱2,500", dueSession: 11 },
    { label: "Payment 2 of 2", amountFormatted: "₱2,500", dueSession: 21 },
  ],
  paymentUrl: "http://localhost:3000/enrollment/pay/cdadfb95-1917-44b2-8e61-96c5be265472",
} satisfies EnrollmentAcknowledgmentEmailProps;
