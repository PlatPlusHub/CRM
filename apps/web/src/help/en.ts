import type { Guide } from "@/help/guide";

export const guide: Guide = {
  start: {
    about: "ORVION follows a trip from the first call to the last payment. Each step is a record linked to the one before it, so anyone who picks up the work sees the whole story.",
    steps: [
      "Someone asks about a trip: add a lead in [Nav.leads]. It holds what they want and who follows it up.",
      "Price the trip in [Nav.quotations] and send the offer.",
      "The customer agrees: open a booking in [Nav.bookings] with its services and travellers.",
      "Keep the passports, visas and vouchers in [Nav.documents].",
      "Finance issues the invoice in [Nav.invoices] and records each payment.",
      "Help after the sale goes in [Nav.serviceRequests] and [Nav.complaints].",
    ],
    tips: [
      "You see only the sections, records and buttons your role allows. If something is missing, ask your administrator.",
      "Buttons that change a status appear only when that change is possible now.",
      "Every change is saved with its time and the person who made it.",
    ],
  },
  search: {
    about: "One box to reach any page, start a record or find anything you may see.",
    steps: [
      "Press Ctrl K (⌘K on a Mac), or [Command.open] at the top of the page.",
      "Type a page or an action, such as [Crm.newLead], and press Enter.",
      "To find a record, type a name, phone, number or title and choose the search line at the end of the list.",
    ],
    tips: ["The results cover every list at once; each group links to its full list."],
  },
  notifications: {
    about: "What needs your attention: a lead given to you, a task, an approval.",
    steps: [
      "The bell at the top shows how many are unread.",
      "Press [Notifications.open] to go straight to the record.",
      "Press [Notifications.markRead], or [Notifications.markAllRead] to clear them all.",
    ],
  },
  import: {
    about: "Adds many customers, leads or suppliers at once from a spreadsheet.",
    steps: [
      "Choose what to import, then press [Import.template].",
      "Fill the template in Excel or Google Sheets. Keep the first row as it is, and save the file as CSV UTF-8.",
      "Choose the file and press [Import.submit].",
      "Read the result line by line: each row says if it was saved, already exists, or what to correct.",
    ],
    tips: ["Correct only the rows that were not saved and import again: a row that already exists is not added twice."],
  },
  workspace: {
    about: "Your day at a glance: your leads, sales and bookings, and the sections you can open.",
    steps: [
      "Read the figures at the top; they cover only the records you may see.",
      "Press a section under your modules to open it.",
      "Start the day in [Nav.tasks]: what is late comes first.",
    ],
    tips: ["Press a group title in the side menu to fold it. The app remembers it on this device."],
  },
  customers: {
    about: "Everyone you deal with, each with contacts, notes, consents, leads and history on one page.",
    steps: [
      "Search by name, phone or email before adding anyone.",
      "Press [Crm.newCustomer], fill in the name and a phone or email, then press [Crm.write.createCustomer].",
      "If the app shows customers with the same details, open the existing one instead of adding a second.",
      "On the customer's page, use [Crm.write.logInteraction] after each call or message, and [Crm.write.addNote] for what colleagues should know.",
    ],
    tips: [
      "Two records for one person? Use [Crm.merge.title] on the one to close. It cannot be undone from the app.",
      "A confidential note is seen only by you and by staff who read the whole company.",
    ],
  },
  leads: {
    about: "Each lead is one request for a trip, followed until it is won or lost.",
    steps: [
      "Press [Crm.newLead] and write what the customer wants and where they came from.",
      "Call them, then press [Crm.write.logInteraction]: the lead moves to contacted.",
      "Move the lead on from its [Crm.work.title] panel as it advances.",
      "When it ends, press [Crm.work.close] and choose the real reason. A won lead can be turned into a customer with [Crm.work.convert].",
    ],
    tips: [
      "Sort by next follow-up to see who to call first.",
      "Managers tick new leads and press [Crm.routing.send] to share them fairly.",
    ],
  },
  tasks: {
    about: "What you have promised to do and when, with the late tasks first.",
    steps: [
      "Press [Crm.tasks.new], write the task and set when it is due.",
      "Press [Crm.tasks.move.in_progress] when you begin and [Crm.tasks.move.completed] when you finish.",
      "To pass a task to a colleague, open it and use [Crm.tasks.handOver].",
    ],
    tips: ["Add a task from a customer, lead or booking page and it stays linked to that record."],
  },
  calendar: {
    about: "Due tasks, departures, returns and document expiries on one month, in Cairo time.",
    steps: ["Move between months with the arrows, or return with [Calendar.today].", "Press an entry to open its record."],
  },
  quotations: {
    about: "Priced offers: written as a draft, sent, then accepted or rejected.",
    steps: [
      "Press [Quotations.new], choose the customer and, if there is one, the lead.",
      "Add each service with its quantity and price. Prices can change only while the quotation is a draft.",
      "Press [Quotations.move.sent], then [Quotations.print] to give the customer a copy.",
      "Record the answer with [Quotations.move.accepted] or [Quotations.move.rejected].",
      "Open a booking from the accepted quotation.",
    ],
    tips: ["[Quotations.board] shows the same quotations in columns; drag a card to change its status."],
  },
  mySales: {
    about: "The services you sold and your commission, for a month or any period.",
    steps: [
      "Choose a month with the arrows, or set two dates and press [MySales.show].",
      "Press [MySales.export] to open the list in Excel, or [MySales.print].",
    ],
    tips: ["You see only your own sales here."],
  },
  teamSales: {
    about: "What each seller sold, what it cost and what the company earned, for a month or any period.",
    steps: [
      "Choose a month with the arrows, or set two dates and press [MySales.show].",
      "Read [TeamSales.companyProfit]: the gross profit after the seller's commission.",
      "Press [MySales.export] to open the list in Excel, or [MySales.print].",
    ],
    tips: ["Each currency has its own total; they are never mixed.", "If you can switch branches under the company name, the page follows the branch you choose."],
  },
  serviceRequests: {
    about: "What a customer asks for around a trip: a change, an extra, a paper.",
    steps: [
      "Press [ServiceRequests.new], choose the customer and link the booking if there is one.",
      "Press [ServiceRequests.move.in_progress] when you start, and show who you are waiting for.",
      "Press [ServiceRequests.move.resolved] when it is done, then [ServiceRequests.move.closed].",
    ],
  },
  complaints: {
    about: "What went wrong for a customer, from the first word to the solution.",
    steps: [
      "Press [Complaints.new] and describe it in the customer's words, with its severity.",
      "Press [Complaints.move.acknowledged] so everyone knows it is in hand.",
      "Write what was done in [Complaints.resolution], then press [Complaints.move.resolved].",
    ],
    tips: ["An honest category helps the company see what keeps going wrong."],
  },
  conversations: {
    about: "One thread for each conversation, whatever the channel: calls, WhatsApp, email.",
    steps: [
      "Press [Conversations.new] and choose the channel and the customer.",
      "Add each message you sent or received with [Conversations.send].",
      "Show who it is waiting for, and press [Conversations.move.closed] at the end.",
    ],
    tips: ["Messages are a record of what was said; the app does not send them to the customer."],
  },
  bookings: {
    about: "Each trip sold: its services, travellers, costs and progress.",
    steps: [
      "Press [Bookings.new], choose the customer and link the accepted quotation.",
      "Add each service (flight, hotel, visa) with its cost, price and supplier, then its travellers.",
      "Press [Bookings.move.pending_approval]. A manager then uses [Bookings.move.confirmed].",
      "Confirm each service with its supplier, and write its details such as flight times or the hotel.",
      "Press [Bookings.move.completed] when the trip is over.",
    ],
    tips: [
      "A service marked [Bookings.financeApproval] cannot start until finance agrees.",
      "Cancelling a booking or a service needs a reason, kept in its history.",
    ],
  },
  suppliers: {
    about: "The airlines, hotels and partners you buy from, with their payment terms and credit.",
    steps: ["Press [Suppliers.new] and fill in the name, type and payment term.", "Open a supplier to see its contacts and how much of its credit is in use."],
  },
  invoices: {
    about: "What each customer owes, with every payment and receipt.",
    steps: [
      "Press [Invoices.new], choose the customer and booking, and set the amount.",
      "Check the draft, then press [Invoices.move.issued]. A draft takes no payments.",
      "When money arrives, press [Invoices.pay], then [Invoices.issueReceipt].",
      "Press [Invoices.print] for a paper or PDF copy.",
    ],
    tips: ["A wrong invoice is voided with a reason, never deleted."],
  },
  refunds: {
    about: "Money returned to a customer, from the request to the payout.",
    steps: [
      "Press [Refunds.new], choose the customer and the payment, and write the reason.",
      "Someone with the right to approve presses [Refunds.move.approved] or [Refunds.move.rejected].",
      "Press [Refunds.move.processing] when the payout begins and [Refunds.move.completed] when the money has left.",
    ],
  },
  supplierPayments: {
    about: "What you paid your suppliers, and how.",
    steps: ["Press [SupplierPayments.new], choose the supplier and write the amount and method.", "Add the bank or wallet reference so the payment can be traced."],
  },
  statements: {
    about: "What customers still owe you and what you still owe suppliers.",
    steps: ["Switch between [Statements.customers] and [Statements.suppliers].", "Search for a name, or press [Statements.print] to share the list."],
    tips: ["Each currency is counted on its own; amounts in different currencies are never added together."],
  },
  documents: {
    about: "Passports, visas, tickets and vouchers, each kept with its traveller, booking or supplier.",
    steps: [
      "Press [Documents.new], choose what it belongs to, its type and the file.",
      "Add the expiry date for passports and visas.",
      "Use the expiry views to see what runs out in the next 30, 60 or 90 days.",
      "To replace a file, open the document and use [Documents.addVersion]. The old one is kept.",
    ],
    tips: ["A confidential document opens only for staff who may see financial documents."],
  },
  marketing: {
    about: "Your campaigns and the calls they bring, so Google Ads learns which ads work.",
    steps: [
      "Add each campaign with [Marketing.new], using the same ID the ad platform shows.",
      "Press [Marketing.logCall] for each call from an ad.",
      "Open a good lead and press [Marketing.record]: Google Ads is told the call was worth it.",
    ],
  },
  adminUsers: {
    about: "Your colleagues, their roles and their branches.",
    steps: [
      "Press [Admin.newMember] and fill in the name and email.",
      "On the member's page, give a role with [Admin.assignRole] and choose how far it reaches.",
      "Place them in a branch with [Admin.placeMember].",
      "Add or remove single permissions if the role does not fit exactly.",
    ],
    tips: ["Someone left or lost a phone? Open [Admin.securitySection] on their page to suspend the account or reset its sign-in."],
  },
  adminBranches: {
    about: "Your offices and the departments in each.",
    steps: ["Add an office with [Admin.newBranch].", "Add its departments with [Admin.newDepartment]: leads and staff are shared out by branch and department."],
  },
  adminRoles: {
    about: "The roles you can give and what each one allows. This page is for reading.",
    steps: ["Open a role to see its permissions.", "Give roles to a colleague on their page in [Nav.adminUsers]."],
  },
  settings: {
    about: "Your details, how the app looks, and your account's safety.",
    steps: [
      "Choose the [Appearance.theme] and the [Appearance.lighting] you like. They are kept on this device.",
      "Change the language at the top of any page.",
      "Lost a phone or laptop? Press [Settings.signOutEverywhere].",
    ],
    tips: ["Your name, email and phone are kept by your administrator."],
  },
};
