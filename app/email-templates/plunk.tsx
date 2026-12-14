import { Html, Head, Body, Container, Text, Heading, Hr, Link, Section } from "@react-email/components";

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
