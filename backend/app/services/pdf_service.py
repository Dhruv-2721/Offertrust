import io
import os
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

def generate_offer_pdf(
    candidate_name: str,
    company_name: str,
    job_title: str,
    job_location: str,
    fixed_salary: float,
    variable_salary: float,
    total_ctc: float,
    currency: str,
    offer_date: str,
    joining_date: str,
    offertrust_id: str,
    output_path: str
):
    doc = SimpleDocTemplate(output_path, pagesize=letter, rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40)
    story = []
    styles = getSampleStyleSheet()

    # Title & Header
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontSize=22,
        leading=26,
        textColor=colors.HexColor('#0F172A'),
        fontName='Helvetica-Bold'
    )
    subtitle_style = ParagraphStyle(
        'DocSub',
        parent=styles['Normal'],
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#64748B')
    )
    heading_style = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontSize=14,
        leading=18,
        textColor=colors.HexColor('#1E293B'),
        fontName='Helvetica-Bold'
    )
    body_style = ParagraphStyle(
        'Body',
        parent=styles['Normal'],
        fontSize=10,
        leading=15,
        textColor=colors.HexColor('#334155')
    )

    story.append(Paragraph(f"<b>{company_name.upper()}</b>", title_style))
    story.append(Paragraph("OFFICIAL EMPLOYMENT OFFER LETTER", ParagraphStyle('Sub', parent=subtitle_style, fontSize=12, leading=16, textColor=colors.HexColor('#2563EB'))))
    story.append(Spacer(1, 10))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#CBD5E1'), spaceAfter=15))

    story.append(Paragraph(f"<b>Date:</b> {offer_date or 'November 29, 2026'}<br/><b>OfferTrust ID:</b> {offertrust_id}", subtitle_style))
    story.append(Spacer(1, 15))

    story.append(Paragraph(f"Dear <b>{candidate_name}</b>,", body_style))
    story.append(Spacer(1, 10))
    story.append(Paragraph(
        f"We are delighted to extend this formal offer of employment for the position of <b>{job_title}</b> at <b>{company_name}</b>, based out of <b>{job_location}</b>. "
        f"Our team was thoroughly impressed by your credentials and we believe your skills will contribute significantly to our mission.",
        body_style
    ))
    story.append(Spacer(1, 15))

    story.append(Paragraph("<b>Compensation Structure</b>", heading_style))
    story.append(Spacer(1, 8))

    table_data = [
        [Paragraph("<b>Component</b>", body_style), Paragraph("<b>Annual Amount (" + currency + ")</b>", body_style)],
        [Paragraph("Fixed Base Salary", body_style), Paragraph(f"{currency} {fixed_salary:,.2f}", body_style)],
        [Paragraph("Variable / Performance Bonus", body_style), Paragraph(f"{currency} {variable_salary:,.2f}", body_style)],
        [Paragraph("<b>Total Cost to Company (CTC)</b>", body_style), Paragraph(f"<b>{currency} {total_ctc:,.2f}</b>", body_style)]
    ]
    t = Table(table_data, colWidths=[260, 200])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#F1F5F9')),
        ('TEXTCOLOR', (0,0), (-1,0), colors.HexColor('#0F172A')),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
        ('BACKGROUND', (0,3), (-1,3), colors.HexColor('#EFF6FF')),
    ]))
    story.append(t)
    story.append(Spacer(1, 15))

    story.append(Paragraph("<b>Terms & Verification Security Notice</b>", heading_style))
    story.append(Spacer(1, 8))
    story.append(Paragraph(
        f"<b>Expected Date of Joining:</b> {joining_date or 'Mutually Agreed Date'}<br/>"
        "This recruitment offer is cryptographically signed and registered with the <b>OfferTrust Global Verification Protocol</b>. "
        "Any prospective employer or verifying entity can authenticate the authenticity of this document by querying the public registry.",
        body_style
    ))
    story.append(Spacer(1, 20))

    # OfferTrust Verification Badge
    badge_data = [
        [
            Paragraph(
                f"<b>OFFERTRUST DIGITAL VERIFICATION SEAL</b><br/>"
                f"<font size=8 color='#059669'>AUTHENTICATED & SECURE RECRUITMENT RECORD</font><br/>"
                f"<font size=8>OfferTrust ID: <b>{offertrust_id}</b></font><br/>"
                f"<font size=8 color='#64748B'>Public Verify URL: http://localhost:5173/verify/{offertrust_id}</font>",
                body_style
            )
        ]
    ]
    tb = Table(badge_data, colWidths=[460])
    tb.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#ECFDF5')),
        ('BOX', (0,0), (-1,-1), 1.5, colors.HexColor('#10B981')),
        ('PADDING', (0,0), (-1,-1), 12),
    ]))
    story.append(tb)

    story.append(Spacer(1, 25))
    story.append(Paragraph("Sincerely,<br/><b>Authorized Human Resources</b><br/>" + company_name, body_style))

    doc.build(story)
    return output_path
