import { daysFromNow } from '../utils/format';
export const currentUser = {
    name: 'Alex Morgan',
    email: 'alex.morgan@vista.app'
};
/* ---------- Mails ---------- */
export const mails = [
    {
        id: 'm1',
        fromName: 'Rachel Kim',
        fromEmail: 'rachel.kim@northwindlogistics.com',
        to: 'ops@vista.app',
        date: '2026-10-20T08:14:00',
        subject: 'Shipment delayed — action needed before Friday',
        urgency: 92,
        body: `Hi team,

Our carrier has informed us that container NWL-55821 (your order of 1,200 units of Aura Wireless Earbuds) is held at the Rotterdam port due to a customs documentation mismatch.

To release the shipment before Friday's cut-off, we need an updated commercial invoice and the certificate of origin. If we don't receive them by Thursday 5 PM CET, the container will roll to next week's vessel and storage fees of roughly €340/day will apply.

Could you confirm who on your side can send the documents?

Best regards,
Rachel Kim
Account Manager, Northwind Logistics`,
        draftReply: `Hi Rachel,

Thank you for the heads-up on container NWL-55821. I've asked our finance team to issue the corrected commercial invoice and the certificate of origin today — you should have both in your inbox by Wednesday noon CET, well ahead of the Thursday deadline.

Please let me know right away if customs needs anything else so we can avoid the roll-over and storage fees.

Best regards,
Alex Morgan
Operations, Vista`
    },
    {
        id: 'm2',
        fromName: 'Daniel Ortiz',
        fromEmail: 'd.ortiz@acmeretail.com',
        to: 'ops@vista.app',
        date: '2026-10-19T16:42:00',
        subject: 'Invoice #INV-2041 overdue by 30 days',
        urgency: 86,
        body: `Hello,

This is a reminder that invoice #INV-2041 for $18,450.00, issued on September 18, is now 30 days past due.

Per our agreement, a late fee of 1.5% will be applied after 45 days. Please arrange payment or let us know if there is an issue with the invoice so we can resolve it quickly.

Thanks,
Daniel Ortiz
Accounts Receivable, Acme Retail`,
        draftReply: `Hi Daniel,

Thanks for the reminder, and apologies for the delay on invoice #INV-2041. The payment of $18,450.00 has been approved and is scheduled to go out by bank transfer this Thursday.

I'll send you the remittance confirmation as soon as it's processed.

Kind regards,
Alex Morgan
Operations, Vista`
    },
    {
        id: 'm3',
        fromName: 'Priya Nair',
        fromEmail: 'priya@brightpathcapital.io',
        to: 'ops@vista.app',
        date: '2026-10-19T11:05:00',
        subject: 'Contract renewal terms — signature required',
        urgency: 78,
        body: `Hi Alex,

Attached are the renewal terms for our services agreement, which expires on October 31. The main changes are a 4% fee adjustment and an extended 18-month term with a 60-day termination notice.

We'd need the signed copy back by October 27 to avoid any lapse in service. Happy to set up a call if you'd like to walk through the changes.

Warm regards,
Priya Nair
Partnerships, BrightPath Capital`,
        draftReply: `Hi Priya,

Thanks for sending over the renewal terms. We're reviewing the fee adjustment and the 18-month term internally and expect to have the signed copy back to you by October 24.

A short call to go over the termination clause would be helpful — would Thursday at 2 PM work for you?

Best,
Alex Morgan
Operations, Vista`
    },
    {
        id: 'm4',
        fromName: 'Marcus Chen',
        fromEmail: 'marcus.chen@gmail.com',
        to: 'support@vista.app',
        date: '2026-10-18T19:27:00',
        subject: 'Damaged order #48213 — requesting refund',
        urgency: 74,
        body: `Hi,

My order #48213 (Nordic Oak Desk Lamp) arrived today with a cracked base and the shade dented. The outer box was clearly crushed in transit. I've attached photos.

I'd like a full refund or a replacement as soon as possible — this was meant to be a gift for this weekend.

Thanks,
Marcus`,
        draftReply: `Hi Marcus,

I'm really sorry your Nordic Oak Desk Lamp arrived damaged — thank you for sending the photos. We've shipped a replacement with express delivery at no cost, so it should arrive by Friday, in time for the weekend.

There's no need to return the damaged lamp. If you'd prefer a full refund instead, just reply and I'll process it right away.

Best regards,
Alex Morgan
Customer Care, Vista`
    },
    {
        id: 'm5',
        fromName: 'Sofia Rossi',
        fromEmail: 'sofia@lumenstudio.co',
        to: 'ops@vista.app',
        date: '2026-10-18T10:12:00',
        subject: 'Q4 campaign assets ready for review',
        urgency: 63,
        body: `Hi Alex,

The Q4 holiday campaign assets are ready: 6 social formats, 2 hero banners and the email header set. You'll find everything in the shared folder.

We'd love your feedback by Wednesday so we can finalize and hand off to the media team on Friday.

Cheers,
Sofia Rossi
Creative Lead, Lumen Studio`,
        draftReply: `Hi Sofia,

Thanks — the assets look great at first glance. I'll share consolidated feedback from our team by Wednesday end of day so you can stay on track for Friday's hand-off.

Cheers,
Alex Morgan
Operations, Vista`
    },
    {
        id: 'm6',
        fromName: 'James Whitaker',
        fromEmail: 'j.whitaker@vista.app',
        to: 'ops@vista.app',
        date: '2026-10-17T14:30:00',
        subject: 'Budget variance report for September',
        urgency: 55,
        body: `Hi all,

Please find the September budget variance report attached. Operations is 6.2% over budget, mainly driven by expedited shipping and higher packaging costs.

Could each owner add a short comment on their line items before the leadership review next Tuesday?

Thanks,
James`,
        draftReply: `Hi James,

Thanks for the report. I'll add comments on the operations line items by Friday — the overspend is largely from expedited shipments during the September stockouts, which we've since addressed with a new reorder threshold.

Best,
Alex`
    },
    {
        id: 'm7',
        fromName: 'Aisha Bello',
        fromEmail: 'aisha.bello@greenpack.com',
        to: 'purchasing@vista.app',
        date: '2026-10-16T09:48:00',
        subject: 'Updated price list effective November 1',
        urgency: 48,
        body: `Dear customer,

Due to rising raw material costs, our packaging price list will be updated effective November 1. Corrugated boxes will increase by an average of 3.5%.

Orders placed before October 31 will be honored at current pricing.

Kind regards,
Aisha Bello
Sales, GreenPack`,
        draftReply: `Hi Aisha,

Thank you for the advance notice. We'll place our Q4 packaging order before October 31 to lock in current pricing — I'll send the PO by early next week.

Kind regards,
Alex Morgan
Purchasing, Vista`
    },
    {
        id: 'm8',
        fromName: 'Tom Becker',
        fromEmail: 'tom@crestpartners.de',
        to: 'ops@vista.app',
        date: '2026-10-15T15:20:00',
        subject: 'Partnership proposal follow-up',
        urgency: 41,
        body: `Hi Alex,

Following up on our call last week regarding a co-marketing partnership in the DACH region. I've drafted a one-page proposal outlining the revenue share and launch timeline.

Let me know if you have time for a follow-up next week.

Best,
Tom Becker
Crest Partners`,
        draftReply: `Hi Tom,

Thanks for the proposal — the DACH launch timeline looks promising. I'm available next Tuesday or Wednesday afternoon for a follow-up; feel free to send an invite for whichever suits you.

Best,
Alex Morgan
Operations, Vista`
    },
    {
        id: 'm9',
        fromName: 'Elena Petrova',
        fromEmail: 'elena.petrova@vista.app',
        to: 'team@vista.app',
        date: '2026-10-14T12:00:00',
        subject: 'Team offsite planning — date poll',
        urgency: 32,
        body: `Hi everyone,

We're planning our winter team offsite! Please vote for your preferred dates in the poll by Friday: Dec 3–4, Dec 10–11 or Jan 14–15.

Looking forward to it,
Elena`,
        draftReply: `Hi Elena,

Thanks for organizing! I've voted in the poll — Dec 10–11 works best for me, with Jan 14–15 as a backup.

Best,
Alex`
    },
    {
        id: 'm10',
        fromName: 'Lucas Martin',
        fromEmail: 'lucas.martin@outlook.com',
        to: 'support@vista.app',
        date: '2026-10-13T18:05:00',
        subject: 'Thank you for the quick delivery!',
        urgency: 22,
        body: `Hello,

Just wanted to say thank you — my running shoes arrived a day earlier than expected and fit perfectly. Great service!

Lucas`,
        draftReply: `Hi Lucas,

Thank you so much for the kind words! We're glad the Trailblazers arrived early and fit perfectly. Enjoy your runs, and don't hesitate to reach out if you ever need anything.

Best,
Alex Morgan
Customer Care, Vista`
    },
    {
        id: 'm11',
        fromName: "Kevin O'Brien",
        fromEmail: 'billing@cloudmetrics.io',
        to: 'ops@vista.app',
        date: '2026-10-12T07:30:00',
        subject: 'Your monthly usage summary',
        urgency: 18,
        body: `Hi Vista team,

Here's your September usage summary: 2.4M events tracked, 18 active seats, and 99.98% uptime. Your plan renews automatically on November 1.

No action is required.

The CloudMetrics Team`,
        draftReply: `Hi Kevin,

Thanks for the September summary. No changes needed on our side — we're happy to continue with the automatic renewal on November 1.

Best,
Alex Morgan
Operations, Vista`
    },
    {
        id: 'm12',
        fromName: 'Hannah Lee',
        fromEmail: 'insights@retailpulse.com',
        to: 'ops@vista.app',
        date: '2026-10-11T06:00:00',
        subject: 'Industry insights: retail trends for Q4',
        urgency: 9,
        body: `This week in retail:

• Holiday spending is forecast to grow 4.1% year over year.
• Buy-now-pay-later usage continues to climb among 25–34 year olds.
• Sustainable packaging is now a top-3 purchase driver in Europe.

Read the full report on our website.

— Hannah Lee, RetailPulse`,
        draftReply: `Hi Hannah,

Thanks for the Q4 insights — the note on sustainable packaging in Europe is especially relevant for us. Could you share the full report as a PDF?

Best,
Alex Morgan
Operations, Vista`
    }
];
/* ---------- Tasks ---------- */
export const initialTasks = [
    {
        id: 't1',
        title: 'Send customs documents to Northwind',
        description: 'Updated commercial invoice and certificate of origin for container NWL-55821.',
        source: 'Agent',
        priority: 'High',
        status: 'In Progress',
        dueDate: daysFromNow(1)
    },
    {
        id: 't2',
        title: 'Pay Acme Retail invoice #INV-2041',
        description: 'Schedule bank transfer of $18,450 and send remittance confirmation.',
        source: 'Agent',
        priority: 'High',
        status: 'To Do',
        dueDate: daysFromNow(-2)
    },
    {
        id: 't3',
        title: 'Review BrightPath renewal contract',
        description: 'Check 4% fee adjustment and 60-day termination clause before signing.',
        source: 'Agent',
        priority: 'High',
        status: 'To Do',
        dueDate: daysFromNow(4)
    },
    {
        id: 't4',
        title: 'Ship replacement for order #48213',
        description: 'Express delivery for damaged Nordic Oak Desk Lamp.',
        source: 'Manual',
        priority: 'Medium',
        status: 'Done',
        dueDate: daysFromNow(-1)
    },
    {
        id: 't5',
        title: 'Feedback on Q4 campaign assets',
        description: 'Consolidate team comments on social formats and hero banners for Lumen Studio.',
        source: 'Agent',
        priority: 'Medium',
        status: 'In Progress',
        dueDate: daysFromNow(2)
    },
    {
        id: 't6',
        title: 'Annotate September budget variance',
        description: 'Add comments on operations line items ahead of leadership review.',
        source: 'Agent',
        priority: 'Medium',
        status: 'To Do',
        dueDate: daysFromNow(-4)
    },
    {
        id: 't7',
        title: 'Place Q4 packaging order',
        description: 'Lock in current GreenPack pricing before the November 1 increase.',
        source: 'Manual',
        priority: 'Low',
        status: 'To Do',
        dueDate: daysFromNow(9)
    },
    {
        id: 't8',
        title: 'Update supplier contact list',
        description: 'Add new account managers and remove inactive vendors.',
        source: 'Manual',
        priority: 'Low',
        status: 'Done',
        dueDate: daysFromNow(-7)
    }
];
