import type { ReactNode } from "react";
import { Body, Container, Head, Heading, Hr, Html, Link, Section, Text } from "@react-email/components";

function EmailBrandShell({
  badgeText,
  heading,
  subtitle,
  icon = "!",
  children,
}: {
  badgeText: string;
  heading: string;
  subtitle: string;
  icon?: string;
  children: ReactNode;
}) {
  return (
    <Html>
      <Head />
      <Body style={{ fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif", backgroundColor: "#f1f5f9", padding: "24px 12px", color: "#0f172a", margin: "0" }}>
        <Container style={{ backgroundColor: "#ffffff", borderRadius: "12px", overflow: "hidden", maxWidth: "560px", border: "1px solid #e2e8f0" }}>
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
                    {icon}
                  </td>
                </tr>
              </tbody>
            </table>
            <Text style={{ fontSize: "11px", fontWeight: "bold", letterSpacing: "0.1em", textTransform: "uppercase", color: "#fecaca", margin: "0 0 6px" }}>
              {badgeText}
            </Text>
            <Heading style={{ fontSize: "26px", fontWeight: "bold", lineHeight: "1.2", color: "#ffffff", margin: "0 0 8px" }}>
              {heading}
            </Heading>
            <Text style={{ fontSize: "13px", color: "#fee2e2", margin: "0" }}>
              {subtitle}
            </Text>
          </Section>

          <Section style={{ padding: "28px 28px 24px" }}>
            {children}
          </Section>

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

interface EnrollmentWaitlistEmailProps {
  firstName: string;
  fullName: string;
  batchName: string;
  schedule: string;
  tuitionPlan: string;
}

export function EnrollmentWaitlistEmail({
  firstName,
  fullName,
  batchName,
  schedule,
  tuitionPlan,
}: EnrollmentWaitlistEmailProps) {
  return (
    <EmailBrandShell
      badgeText={batchName}
      heading="You're on the waitlist."
      subtitle="We have received your enrollment request."
      icon="•"
    >
      <Text style={{ fontSize: "16px", fontWeight: "bold", color: "#0f172a", margin: "0 0 12px" }}>
        ¡Hola, {firstName}!
      </Text>
      <Text style={{ fontSize: "14px", lineHeight: "1.6", color: "#475569", margin: "0 0 20px" }}>
        Thank you for your interest in Academia de Español Rico. All available slots for your preferred schedule are currently reserved, so we have placed your request on our priority waitlist.
      </Text>

      <Section style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "18px 20px", margin: "0 0 22px" }}>
        <Text style={{ fontSize: "10px", fontWeight: "bold", letterSpacing: "0.08em", textTransform: "uppercase", color: "#64748b", margin: "0 0 4px" }}>
          Waitlist Summary
        </Text>
        <Text style={{ fontSize: "17px", fontWeight: "bold", color: "#0f172a", margin: "0 0 12px" }}>
          Spanish Foundations
        </Text>
        <Hr style={{ borderColor: "#e2e8f0", margin: "0 0 12px" }} />
        <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>Student Name</Text>
        <Text style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a", margin: "0 0 10px" }}>{fullName}</Text>
        <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>Requested Schedule</Text>
        <Text style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a", margin: "0 0 10px" }}>{schedule}</Text>
        <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>Selected Tuition Plan</Text>
        <Text style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a", margin: "0" }}>{tuitionPlan}</Text>
      </Section>

      <Section style={{ backgroundColor: "#fef2f2", borderLeft: "3px solid #991b1b", borderRadius: "0 8px 8px 0", padding: "12px 16px", margin: "0 0 20px" }}>
        <Text style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a", margin: "0 0 4px" }}>
          No payment is required right now.
        </Text>
        <Text style={{ fontSize: "12px", lineHeight: "1.5", color: "#475569", margin: "0" }}>
          As soon as a slot becomes available, our admissions team will send you a follow-up email with your secure payment link and instructions to confirm your seat.
        </Text>
      </Section>

      <Text style={{ fontSize: "13px", lineHeight: "1.6", color: "#475569", margin: "0 0 16px" }}>
        If you would like to transfer to another available schedule or have any questions, please reply directly to this email to contact our admissions admin.
      </Text>

      <Text style={{ fontSize: "14px", fontWeight: "bold", color: "#0f172a", margin: "0 0 2px" }}>
        ¡Hasta pronto!
      </Text>
      <Text style={{ fontSize: "13px", color: "#64748b", margin: "0" }}>
        AER Admissions Team
      </Text>
    </EmailBrandShell>
  );
}

interface EnrollmentPaymentExpiredEmailProps {
  firstName: string;
  fullName: string;
  batchName: string;
  schedule: string;
}

export function EnrollmentPaymentExpiredEmail({
  firstName,
  fullName,
  batchName,
  schedule,
}: EnrollmentPaymentExpiredEmailProps) {
  return (
    <EmailBrandShell
      badgeText={batchName}
      heading="Payment window expired."
      subtitle="Your reserved slot has been released."
      icon="!"
    >
      <Text style={{ fontSize: "16px", fontWeight: "bold", color: "#0f172a", margin: "0 0 12px" }}>
        ¡Hola, {firstName}!
      </Text>
      <Text style={{ fontSize: "14px", lineHeight: "1.6", color: "#475569", margin: "0 0 20px" }}>
        The payment deadline for your enrollment reservation has passed without a verified payment. As a result, your payment link has expired and the reserved slot has been released so other learners may enroll.
      </Text>

      <Section style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "18px 20px", margin: "0 0 22px" }}>
        <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>Student Name</Text>
        <Text style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a", margin: "0 0 10px" }}>{fullName}</Text>
        <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>Batch</Text>
        <Text style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a", margin: "0 0 10px" }}>{batchName}</Text>
        <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>Schedule</Text>
        <Text style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a", margin: "0" }}>{schedule}</Text>
      </Section>

      <Section style={{ backgroundColor: "#fef2f2", borderLeft: "3px solid #991b1b", borderRadius: "0 8px 8px 0", padding: "12px 16px", margin: "0 0 20px" }}>
        <Text style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a", margin: "0 0 4px" }}>
          Still interested in joining?
        </Text>
        <Text style={{ fontSize: "12px", lineHeight: "1.5", color: "#475569", margin: "0" }}>
          Please reply directly to this email to contact our admissions admin and request a reissued slot and payment link. Reissuance is subject to current seat availability.
        </Text>
      </Section>

      <Text style={{ fontSize: "13px", lineHeight: "1.6", color: "#475569", margin: "0 0 16px" }}>
        If you have already sent your payment before the deadline, kindly reply with your receipt screenshot and reference number so our team can review it right away.
      </Text>

      <Text style={{ fontSize: "14px", fontWeight: "bold", color: "#0f172a", margin: "0 0 2px" }}>
        Warm regards,
      </Text>
      <Text style={{ fontSize: "13px", color: "#64748b", margin: "0" }}>
        AER Admissions Team
      </Text>
    </EmailBrandShell>
  );
}

export type AdminSlotAlertItem = {
  scheduleName: string;
  batchName: string;
  occupied: number;
  maxSlots: number;
  available: number;
  waitlistedCount: number;
  reason: string;
  asOfText: string;
  manageUrl: string;
  expiredUrl?: string;
  nextWaitlistedName?: string;
  nextWaitlistedEmail?: string;
};

export function AdminSlotsAvailableEmail({
  heading,
  intro,
  items,
}: {
  heading: string;
  intro: string;
  items: AdminSlotAlertItem[];
}) {
  return (
    <EmailBrandShell
      badgeText="Admin Action Needed"
      heading={heading}
      subtitle="Waitlisted students are ready to be promoted."
      icon="!"
    >
      <Text style={{ fontSize: "14px", lineHeight: "1.6", color: "#475569", margin: "0 0 20px" }}>
        {intro}
      </Text>

      {items.map((item) => (
        <Section
          key={`${item.scheduleName}-${item.reason}`}
          style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "16px 18px", margin: "0 0 16px" }}
        >
          <Text style={{ fontSize: "15px", fontWeight: "bold", color: "#0f172a", margin: "0 0 4px" }}>
            {item.scheduleName}
          </Text>
          <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 10px" }}>
            {item.batchName} · {item.reason} · As of {item.asOfText}
          </Text>
          <Text style={{ fontSize: "13px", color: "#334155", margin: "0 0 10px" }}>
            <strong>Capacity at time of notice:</strong> {item.occupied} / {item.maxSlots} filled ({item.available} open) ·{" "}
            <strong>{item.waitlistedCount} waitlisted</strong>
          </Text>
          {item.nextWaitlistedName && (
            <Text style={{ fontSize: "13px", color: "#334155", margin: "0 0 12px" }}>
              <strong>Next in line at time of notice:</strong> {item.nextWaitlistedName}
              {item.nextWaitlistedEmail ? ` (${item.nextWaitlistedEmail})` : ""}
            </Text>
          )}
          <div style={{ marginTop: "8px" }}>
            <Link
              href={item.manageUrl}
              style={{
                display: "inline-block",
                backgroundColor: "#991b1b",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: "bold",
                textDecoration: "none",
                padding: "9px 16px",
                borderRadius: "6px",
                marginRight: "8px",
              }}
            >
              Manage Waitlist &amp; Slots
            </Link>
            {item.expiredUrl && (
              <Link
                href={item.expiredUrl}
                style={{
                  display: "inline-block",
                  backgroundColor: "#ffffff",
                  color: "#172554",
                  border: "1px solid #cbd5e1",
                  fontSize: "12px",
                  fontWeight: "bold",
                  textDecoration: "none",
                  padding: "8px 14px",
                  borderRadius: "6px",
                }}
              >
                View Released Request
              </Link>
            )}
          </div>
        </Section>
      ))}
    </EmailBrandShell>
  );
}
