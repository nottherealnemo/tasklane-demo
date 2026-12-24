/* What is in the sample tasks: a year at Fernhill Digital, an invented company that sells, sets up and supports software from other vendors.
   Its customers, prices, discounts and deals are invented too, and none of the vendors has anything to do with it.
   by: who asked for it. on, start, review: when it was created, begun and put up for review. est: points. blocked: what it waits for. near: related.
   dept: the department it is in, if not that of the person it is assigned to. steps: the checklist, "x " in front of what is done.
   files: see files.js. log: other changes, as [day, who, field, from, to]. text: ## heading, - or 1. list, > quote, **bold**, `code`, @XX a person, and a task's key is a link to it. */
const BEDROCK = ["https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html", "What is Amazon Bedrock"], MARKET = ["https://docs.aws.amazon.com/marketplace/latest/userguide/product-submission.html", "AWS Marketplace: submitting a product"],
  CHAT = ["https://platform.claude.com/docs/en/about-claude/use-case-guides/customer-support-chat", "Claude: customer support guide"], SHARING = ["https://help.salesforce.com/s/articleView?id=sf.sharing_model.htm", "Salesforce Help: sharing settings"],
  SECURITY = ["https://trailhead.salesforce.com/content/learn/modules/data_security", "Trailhead: data security"], REST = ["https://developer.salesforce.com/docs/platform/api-rest/guide/intro-rest.html", "Salesforce REST API"],
  WORKSPACE = ["https://knowledge.workspace.google.com/", "Google Workspace admin help"], IMPORT = ["https://support.google.com/a/answer/6003169", "Google Workspace: data import"], TWOSTEP = ["https://support.google.com/a/answer/175197", "Google Workspace: 2-step verification"],
  NETSUITE = ["https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/", "NetSuite help"], USABILITY = ["https://www.nngroup.com/articles/usability-testing-101/", "Usability testing 101"], CSV = ["https://datatracker.ietf.org/doc/html/rfc4180", "RFC 4180: the CSV format"], CAMPAIGN = ["https://support.google.com/analytics/answer/10917952", "Google Analytics: campaign links"];

export const WORK = {
  /* Harlow Retail CRM */
  "Run discovery workshops at Harlow": { key: "HAR-1", by: "DV", on: "08-10", start: "08-10", prio: "high", est: 5, labels: ["Discovery"], near: ["HAR-2"],
    text: `Harlow Retail has 38 home-goods stores. Customer questions are kept in shared mailboxes and in spreadsheets, so nobody can see what a customer was told before. @DV won the first meeting; these three workshops show what they really need.

## People to hear
- Priya Shah, head of customer service
- Owen Clarke, IT
- four store managers, two from large stores and two from small ones

## Accepted when
- the way a question travels today is drawn, from store to answer
- the ten most common questions are listed with how often they come
- Priya has confirmed the notes in writing`,
    steps: ["x Workshop 1: customer service", "x Workshop 2: store managers", "x Workshop 3: IT and data", "x Send the notes to Priya"] },
  "Design the Salesforce solution": { key: "HAR-2", by: "DV", on: "08-28", start: "09-07", prio: "high", est: 8, labels: ["Salesforce", "Discovery"], near: ["HAR-1", "HAR-8"],
    text: `Turns what we heard in HAR-1 into a design that Harlow can say yes to and Delivery can build from.

## The design in short
1. Service Cloud for the 75 people who answer customers
2. Sales Cloud for the 45 people in business sales
3. One customer record for both, with the store as a field on it
4. Email and web form become cases; phone calls are typed in by hand in the first year

**Left out on purpose:** the loyalty card and the till system. Owen wants to replace the tills in 2027, so a connection now would be thrown away.

## Accepted when
- @TA has checked that every part can be built with standard features
- Harlow has agreed to the list of what is left out`,
    steps: ["x Data model with customer, store and case", "x Case steps from new to closed", "x List of what is left out", "x Review with Delivery"], links: [SHARING],
    log: [["09-22", "MN", "est", 5, 8]] },
  "Estimate the delivery work": { key: "HAR-3", by: "MN", on: "09-25", start: "10-06", prio: "high", est: 3, labels: ["Pricing", "Salesforce"], parent: "HAR-4", near: ["HAR-6"],
    text: `The number of days in the proposal comes from here, so it has to be one we can keep. It is based on the design in HAR-2.

## The estimate
- Setting up both clouds: **18 days**
- Service desk and case steps: **14 days**
- Moving the data: **12 days**
- Training: **8 days**
- Testing: **8 days**
- Project lead: **4 days**

That is 64 days. At $950 a day it comes to **$60,800**.

## What it takes for granted
- Harlow delivers its contact lists in one format, see HAR-12
- one round of changes after testing, not more

## Accepted when
- the days and the price are the same in HAR-4
- someone who did not write it has checked it`,
    steps: ["x Go through the design with Nikhil", "x Compare with two earlier projects", "x Add testing and training", "x Second pair of eyes"], files: ["sample-estimate"] },
  "Finish the Harlow proposal": { key: "HAR-4", by: "DV", on: "09-25", start: "10-05", prio: "urgent", est: 5, labels: ["Proposal", "Salesforce"], blocked: ["PAR-3"], near: ["HAR-2", "HAR-6"],
    text: `The proposal Harlow’s board decides on. Priya asked for it by October 12. It is late because the price page **waits for the discount from Salesforce** (PAR-3); everything else is written.

## What is in it
1. What we heard, in Harlow’s own words
2. The solution, with two pictures
3. Plan and people
4. Price for the first year

## The price
Licenses cost $178,000 a year at list price, and delivery is $60,800. Without a discount the first year is **$238,800**. With the 18% we asked for, licenses are $145,960 and the first year is **$206,760**.

## Accepted when
- the numbers match HAR-3 and HAR-5
- @DV and @SB have both read the price page
- it is six pages or less`,
    steps: ["x What we heard", "x Solution and pictures", "x Plan and people", "Price page with the final discount", "Read by Sales and Finance"],
    log: [["10-08", "MN", "prio", "high", "urgent"]] },
  "Choose Salesforce editions and licenses": { key: "HAR-5", by: "MN", on: "09-28", start: "10-05", review: "10-13", prio: "high", est: 2, labels: ["Salesforce", "Pricing"], parent: "HAR-4", near: ["PAR-3"],
    text: `Harlow should pay for what people use and not more. The list has 120 people: 45 in business sales and 75 in customer service.

## Proposed
- 45 sales licenses at $1,800 a year: **$81,000**
- 75 service licenses at $1,240 a year: **$93,000**
- one full test system: **$4,000**

Together $178,000 a year at list price.

## Why not one kind for everyone
Service people never open the sales pages. Giving all 120 the larger license would cost $42,000 more a year for nothing.

## Accepted when
- Owen has confirmed the number of people for each team
- @QP has checked the prices against the partner price list`,
    steps: ["x Count people per team with Owen", "x Compare editions", "x Put the numbers in a sheet", "Quang checks the prices"], files: ["sample-licenses"] },
  "Draft the delivery plan for Harlow": { key: "HAR-6", by: "MN", on: "09-28", start: "10-06", prio: "high", est: 3, labels: ["Delivery plan"], near: ["HAR-3", "HAR-4", "HAR-8"],
    text: `Harlow wants to see when its people are needed before it signs. The plan goes into the proposal (HAR-4) as one page.

## Dates to work with
- November 2: we start on the test system
- November 20: contacts are moved
- November 27 is Black Friday. **Nothing changes in the stores from November 23 to 30.**
- December 1 to 11: go live, stores in three groups

## Accepted when
- each week says what we do and what Harlow does
- holidays of @TA and @NR are in it
- Priya’s team has at most two days of work in any week`,
    steps: ["x Phases and dates", "x Who is needed from Harlow", "Agree on the quiet week with Priya", "One-page picture for the proposal"],
    log: [["10-06", "MN", "who", "MN", "TA"]] },
  "Prepare the service desk demo": { key: "HAR-7", by: "DV", on: "10-01", start: "10-12", prio: "medium", est: 5, labels: ["Demo", "Salesforce"], near: ["HAR-2"],
    text: `Priya’s team leads have never seen the tool they would work in all day. A 30-minute demo on November 3, with their own kind of questions instead of sample data.

## The story
1. A customer writes that a lamp arrived broken
2. The case shows her earlier order and an older question
3. The agent answers from a template and orders a new one
4. Priya sees how many cases wait, per store

## Accepted when
- it runs from start to end without slides
- all names and orders in it are made up
- there is a recording in case the connection fails`,
    steps: ["x Write the story", "Set up twelve made-up customers", "Answer templates in Harlow’s tone", "Rehearse with Dao", "Record a spare"] },
  "Set up the Salesforce test system": { key: "HAR-8", by: "TA", on: "10-01", start: "", prio: "medium", est: 8, labels: ["Salesforce", "Setup"], blocked: ["HAR-4"], near: ["HAR-6"],
    text: `A copy of the future system where we build and Harlow tries things out. It starts once the contract is signed, planned for November 2.

## To set up
- the customer record with the store field
- cases from email and from the web form
- three kinds of user: agent, team lead, business sales

Everything is built here first and then moved to the live system, never the other way round.

## Accepted when
- a mail to the test address becomes a case within a minute
- Owen and Priya can sign in with their own accounts
- the setup is written down so @NR could repeat it`,
    steps: ["Order the test system", "Customer record and stores", "Cases from email and web form", "Three kinds of user", "Invite Owen and Priya"], links: [SECURITY] },
  "Prepare the go-live checklist": { key: "HAR-9", by: "MN", on: "10-02", start: "", prio: "medium", est: 3, labels: ["Go live"], near: ["HAR-6"],
    text: `One list that says whether we are ready, so go or no-go is a short talk and not a long meeting. The stores follow in three groups between December 1 and 11.

## Decided on December 4
- **Go** if every sub-task here is completed and no case was lost in the last test week
- **No go** if contacts are missing or people see what they should not

## The way back
The old mailboxes stay open until December 18. If something goes wrong, new questions are sent there again within an hour.

## Accepted when
- each line has one name next to it
- Priya, Owen and @TA have agreed to it`,
    steps: ["Collect what each team needs", "Write the way back", "Name one person per line", "Agree on it with Harlow"] },
  "Check roles and access with Harlow": { key: "HAR-10", by: "TA", on: "10-02", start: "", prio: "high", est: 3, labels: ["Security", "Salesforce"], parent: "HAR-9", blocked: ["HAR-8"],
    text: `Who may see what. Store managers should see the cases of their own store, and nobody outside business sales should see prices agreed with companies.

## To check, one sign-in per role
1. Agent: all cases, no company prices
2. Team lead: the same, and can hand over cases
3. Store manager: only the own store
4. Business sales: company customers and their prices

## Accepted when
- each role was tried with a real sign-in, not only read in the settings
- Owen has signed the list
- leaving Harlow takes a person’s access away the same day`,
    steps: ["Table of roles and what they see", "Try each role", "Go through it with Owen", "Write down what was changed"], links: [SHARING, SECURITY] },
  "Test the store manager screens on phones": { key: "HAR-11", by: "MN", on: "10-02", start: "", prio: "medium", est: 3, labels: ["Testing"], parent: "HAR-9", blocked: ["HAR-8"],
    text: `Store managers have no desk. In the workshops all four said they would look at cases on a phone, between customers, often with a weak signal in the back room.

## Phones to try
- the two models Harlow gives its managers
- one older phone with a small screen
- both upright and sideways

## Accepted when
- a manager can find a case by the customer’s name in under 20 seconds
- a half-written answer survives losing the signal
- nothing needs to be moved sideways to be read`,
    steps: ["Borrow two phones from Owen", "Find a case, answer it, close it", "Try it with a weak signal", "List what to change"] },
  "Move contacts from spreadsheets": { key: "HAR-12", by: "TA", on: "10-05", start: "", prio: "medium", est: 5, labels: ["Data"], parent: "HAR-9", blocked: ["HAR-8"], near: ["HAR-3"],
    text: `Harlow keeps customers in 38 spreadsheets, one per store, with about 21,000 rows. Many people are in more than one.

## Rules
- the same email address is the same person
- without an email address: same name and same postal code
- when two rows disagree, the newer one wins and the older one is kept as a note
- **no birthdays**. Priya agreed that nobody uses them

## Accepted when
- a trial with three stores was checked row by row by their managers
- the number of people before and after can be explained
- the spreadsheets are read-only from the day of the move`,
    steps: ["Get all 38 spreadsheets", "Trial with three stores", "Merge people who are in twice", "Full move into the test system", "Managers check their store"], links: [CSV] },

  /* Support Assistant */
  "Interview five support teams": { key: "SUP-1", by: "MN", on: "08-14", start: "08-17", prio: "medium", est: 5, labels: ["Discovery"], near: ["SUP-2"],
    text: `Before we build a package around an assistant that answers customers, we want to know what support teams would trust it with. Five customers, 45 minutes each.

## What we asked
- Which questions do you answer every day in the same words?
- What must a person always decide?
- What would make you switch it off?

## What we heard
> I don’t mind if it says it doesn’t know. I mind if it makes something up.

All five want it to answer only from their own help pages. Four of five want to read along in the first weeks.

## Accepted when
- all five teams were heard, not only the friendly ones
- the summary fits on two pages and quotes them word for word`,
    steps: ["x Find five teams", "x Write the questions", "x Five interviews", "x Two-page summary"], links: [USABILITY] },
  "Build the first version of the assistant": { key: "SUP-2", by: "MN", on: "09-07", start: "09-14", prio: "high", est: 13, labels: ["AI", "AWS"], near: ["SUP-1", "SUP-8"],
    text: `A first version we can show and test: a chat that answers from a customer’s own help pages. It uses Claude on Amazon Bedrock, so the data stays in the customer’s own AWS account.

## What it does
- answers only from the help pages, with a link to the page
- says so when it does not know
- never asks for card numbers or passwords, and hides them if someone types one

## Accepted when
- 40 of the 50 test questions get a correct answer with the right link
- it answers in under four seconds
- the other ten get an honest “I don’t know”, not a guess`,
    steps: ["x Read help pages into the search", "x Answers with a link to the page", "x Fifty test questions", "x Hide card numbers", "x Demo for the team"], links: [BEDROCK, CHAT],
    log: [["09-21", "NR", "est", 8, 13]] },
  "Write the onboarding plan for pilot customers": { key: "SUP-3", by: "MN", on: "09-30", start: "10-08", prio: "high", est: 3, labels: ["Onboarding"], parent: "SUP-7", near: ["SUP-6"],
    text: `What happens between a signature and the first answered question. The pilot customers are Tidewater Travel and Kestrel Insurance; both have a small team and little time.

## Two weeks, five steps
1. Kick-off call, 30 minutes
2. They send their help pages, we read them in
3. The team tests with 20 of its own questions
4. The assistant answers, a person reads along
5. The assistant answers alone

## Accepted when
- the customer spends **no more than six hours** on it in total
- each step says who does it and how we know it is done
- it fits on two pages`,
    steps: ["x List the steps", "x Ask Nikhil how long reading in takes", "Shorten the sign-up step", "Welcome email", "Read by one customer"] },
  "Define when the assistant hands over to a person": { key: "SUP-4", by: "LH", on: "09-30", start: "10-05", review: "10-12", prio: "high", est: 3, labels: ["AI"], near: ["SUP-1", "SUP-5", "SUP-8"],
    text: `The assistant should give up early enough that nobody gets angry, and late enough that it still helps. This is the list of rules and the words it uses.

## It hands over when
- the customer asks for a person, in any words
- it did not find an answer twice in a row
- it is about a refund, a complaint, an accident or someone’s health
- the customer is upset

## What the person sees
The whole conversation and one line on what it is about, so the customer never has to start again.

## Accepted when
- each rule has two example conversations
- there are messages for during and **outside office hours**
- @LH and @TA agree on the wording`,
    steps: ["x Rules", "x Example conversations", "x Messages outside office hours", "Final wording in the test chat"], links: [CHAT] },
  "Test the assistant with five support agents": { key: "SUP-5", by: "LH", on: "10-01", start: "10-12", prio: "high", est: 5, labels: ["Testing", "AI"], near: ["SUP-4", "SUP-2"],
    text: `Five people who answer customers for a living, 30 minutes each. We watch how they work with the assistant and say as little as possible.

## Each one does
1. Read along while the assistant answers three customers
2. Take over a conversation it hands to them
3. Correct an answer that is wrong

## We want to know
- Do they notice the wrong answer in the second conversation?
- Is the **handover message** clear without an explanation?
- Would they let it answer alone, and after how long?

## Accepted when
- all five sessions are done and noted down
- the three largest problems are tasks of their own`,
    steps: ["x Write the script", "x Invite five agents", "x Session with two agents from Tidewater Travel", "Session with two agents from Kestrel Insurance", "Session with one of our own", "Summary with the three largest problems"], links: [USABILITY], files: ["sample-script"] },
  "Put together the package sheet": { key: "SUP-6", by: "DV", on: "10-06", start: "10-12", prio: "medium", est: 3, labels: ["Pricing", "Package"], near: ["SUP-3", "SUP-9"],
    text: `One page that Sales can send after a first call: what the Support Assistant is, what is in it, and what it costs.

## In the package
- setup: help pages, tone of voice, handover rules, training for the team
- the assistant itself, on Claude in the customer’s AWS account
- a monthly report and one hour of advice

## Price
- setup **$18,500**, once
- **$2,400 a month** for up to 5,000 conversations
- not included: what AWS bills for its own services, about $300 a month at that size

## Accepted when
- @SB has checked that we earn at least 35% on it
- a person who has never heard of it can say back what it does`,
    steps: ["x What is in and what is not", "x Price for setup and month", "Margin checked by Finance", "One-page layout", "Try it on two colleagues"] },
  "Plan the pilot with two customers": { key: "SUP-7", by: "MN", on: "10-07", start: "", prio: "high", est: 5, labels: ["Pilot"], blocked: ["SUP-5"], near: ["SUP-8"],
    text: `Three weeks with real customers’ customers: November 9 to 27, at Tidewater Travel and Kestrel Insurance.

## We measure
- how many questions are answered without a person: we hope for **four of ten**
- how often the team corrects an answer
- what customers say in the one question after a chat

## We stop at once if
- it gives wrong advice about a policy or a booking twice in one day
- either team lead asks for it

## Accepted when
- both customers have signed the one-page agreement
- one person is named for each day, evenings too
- the numbers from before the pilot are written down, to compare`,
    steps: ["One-page agreement", "Numbers from before", "Who watches on which day", "Kick-off with both customers"] },
  "Connect the assistant to Salesforce cases": { key: "SUP-8", by: "LH", on: "10-07", start: "", prio: "medium", est: 8, labels: ["Salesforce", "AI"], near: ["SUP-2", "SUP-4"],
    text: `When the assistant hands over, a case should already be there. Kestrel Insurance works in Salesforce all day and does not want another window open.

## What goes across
- who the customer is, if they signed in
- the conversation as text
- one line on what it is about
- why it was handed over (see SUP-4)

## Accepted when
- the case is there within ten seconds
- if Salesforce does not answer, the conversation is **kept and sent later**, never lost
- the connection has its own account that can create cases and nothing else`,
    steps: ["Own account with few rights", "Create a case from a conversation", "Keep and send later", "Test with Kestrel’s test system"], links: [REST] },
  "Write the AWS Marketplace listing": { key: "SUP-9", by: "QP", on: "10-08", start: "", prio: "low", est: 3, labels: ["AWS", "Package"], blocked: ["SUP-6"], near: ["PAR-2"],
    text: `Companies that already buy from AWS can pay for the package with the budget they have there. For two of our last six deals that would have saved a month.

## The listing needs
- a title of up to 72 characters
- a short description, three highlights and a logo
- the price from the package sheet (SUP-6)
- a film of up to two minutes that shows the assistant at work

## Accepted when
- it says what the package does before it says how
- the terms were read by @SB
- @QP has sent it in, and AWS has replied with no open points`,
    steps: ["Title and highlights", "Description", "Film of up to two minutes", "Terms read by Finance", "Send it in"], links: [MARKET] },

  /* Partner renewals */
  "Count certifications per vendor": { key: "PAR-1", by: "SB", on: "09-18", start: "09-21", prio: "medium", est: 2, labels: ["Certification"], near: ["PAR-2", "PAR-4"],
    text: `Every vendor asks how many of our people passed its exams, and our level depends on it. The old list was from March and three people have left since.

## Valid today
- Salesforce: **14**
- AWS: **11**
- Google Cloud: **6**
- Oracle: **5**
- Claude: **4**

That is 40, held by 23 people. Six of them run out before the end of the year, four of those at Salesforce.

## Accepted when
- each one was looked up at the vendor, not copied from a profile
- people whose certificate runs out know their exam date`,
    steps: ["x Export from each vendor’s portal", "x Compare with our people", "x Remind those who run out this year"], files: ["sample-certifications"] },
  "Compare partner programs for 2027": { key: "PAR-2", by: "SB", on: "10-01", start: "10-02", review: "10-14", prio: "medium", est: 5, labels: ["Partner program"], near: ["PAR-1", "SUP-9"],
    text: `Each program costs us fees, exams and time. The question is where that is worth it next year.

## Compared for each vendor
- yearly fee and exams needed
- discount on licenses and share of a deal
- help with marketing
- deals of the last twelve months that came through it

## First picture
**Keep:** Salesforce and AWS bring 70% of our deals. **Decide:** Google Cloud, where one level up needs four more exams (see PAR-6). **Watch:** Oracle, one deal this year but a large one.

## Accepted when
- @SB agrees with the numbers
- it ends in one clear proposal per vendor`,
    steps: ["x Read five program guides", "x Table of cost and gain", "x Deals per vendor", "Talk it through with Finance"], links: [["https://aws.amazon.com/partners/", "AWS partner program"], ["https://cloud.google.com/partners", "Google Cloud partners"], ["https://www.oracle.com/partner/", "Oracle partner program"]] },
  "Get the Harlow discount approved by Salesforce": { key: "PAR-3", by: "MN", on: "10-02", start: "10-12", prio: "urgent", est: 2, labels: ["Pricing", "Salesforce"], near: ["HAR-5"],
    text: `The Harlow proposal (HAR-4) cannot go out without it. We asked Salesforce for **18%** on 120 licenses and a test system, which is $32,040 off $178,000 a year.

## Our reasons
- Harlow signs for three years
- it is their first Salesforce project, with 38 stores to grow into
- they are also talking to another vendor

## If they say no
From 12% on we can still make the offer. Below that, @DV and @SB decide whether we give up part of our own margin.

## Accepted when
- the approval is in writing, with the date until which it holds
- the discount counts for all three years, not only the first`,
    steps: ["x Register the deal", "x Send the request with our reasons", "Call with the partner manager on Friday", "Approval in writing"],
    log: [["10-08", "MN", "prio", "high", "urgent"], ["10-09", "QP", "due", "2026-10-12", "2026-10-19"]] },
  "Renew the Oracle partner agreement": { key: "PAR-4", by: "SB", on: "10-02", start: "", prio: "medium", est: 2, labels: ["Oracle", "Contract"], near: ["PAR-1", "PAR-2", "ORC-4"],
    text: `Our agreement ends on November 30. Without it we may not resell NetSuite, and Orchard Foods needs its second year of licenses in January.

## New this year
- the yearly fee goes up by 5%
- two people need a NetSuite certificate; **we have two, but one runs out on December 12**
- partners must report open deals every quarter

## Accepted when
- the terms were read by @SB
- the second certificate is renewed or the exam is booked
- both sides have signed before November 20, which leaves ten days to spare`,
    steps: ["Get the new terms", "Read by Finance", "Book the exam", "Sign"] },
  "Reconcile vendor rebates for Q3": { key: "PAR-5", by: "QP", on: "10-05", start: "", prio: "medium", est: 3, labels: ["Rebates"], near: ["PAR-2"],
    text: `Vendors pay part of a deal back to us after each quarter. Last time $1,900 was missing and nobody saw it for two months.

## Expected for July to September
- AWS: **$11,200**
- Salesforce: **$8,300**
- Google Cloud: **$4,650**

Together $24,150.

## How
Match each payment with the deal it is for. What does not match goes to @QP with the deal number, so the vendor can be asked within its 60 days.

## Accepted when
- every deal of the quarter is matched, or has an open question with a date
- the numbers are in the books before the end of November`,
    steps: ["List of deals from Sales", "Statements from three vendors", "Match them", "Ask about what is missing"] },
  "Choose the partner level for Google Cloud": { key: "PAR-6", by: "MN", on: "10-12", start: "", prio: "medium", est: 2, labels: ["Google Cloud", "Partner program"], parent: "PAR-2", near: ["PAR-1", "BRI-3"],
    text: `Stay where we are, or go one level up in 2027? @QP has the numbers in PAR-2; what is missing is whether our next projects need it.

## One level up means
- four more exams, about 12 working days in all
- a named contact at Google Cloud
- 5% more discount on Workspace licenses. For Brightwater that is **$434 a month**

## Think about
Brightwater is the only large Google customer today. Two more are talking to us, both for Workspace and both small.

## Accepted when
- the choice is written down in half a page with the reason
- if we go up: four people have said yes to an exam`,
    steps: ["Which deals of 2027 would need it", "Ask who would take an exam", "Half a page with the choice"], links: [["https://partners.cloud.google.com/", "Google Cloud partner portal"]] },

  /* Autumn campaign */
  "Plan the campaign budget": { key: "AUT-1", by: "DV", on: "08-03", start: "08-03", prio: "medium", est: 3, labels: ["Budget"], near: ["AUT-3", "AUT-7"],
    text: `The campaign brings companies to the Support Assistant between October and December. Finance gave us **$24,000**.

## Where it goes
- Search ads: $9,000
- Social ads: $7,500
- Webinar: $4,000
- Email: $1,000
- Kept back until we see what works: $2,500

## Rule for moving money
After the first two weeks, up to a third of a channel may move to a better one. Above that we ask @SB.

## Accepted when
- each channel has a number we expect from it, not only a cost
- @SB has agreed`,
    steps: ["x Costs of last autumn", "x Split over channels", "x What we expect from each", "x Agreed with Finance"], files: ["sample-budget"] },
  "Set up lead tracking from form to deal": { key: "AUT-2", by: "HL", on: "09-21", start: "10-05", prio: "high", est: 5, labels: ["Leads", "Salesforce"], near: ["AUT-5", "AUT-7"],
    text: `We know how many people fill in the form, and we know which deals we win. We do not know which form became which deal, so nobody can say what an ad was worth.

## To follow
1. Which ad or email someone came from
2. The form they filled in
3. The first call
4. The deal, won or lost

## Accepted when
- a test lead can be followed through all four steps
- it works without cookies from others, and **only after someone agreed** to be measured
- @HL can read the result without asking Sales`,
    steps: ["x One naming rule for campaign links", "x Hidden field in the form", "Copy it to the lead in Salesforce", "Report from ad to deal", "Follow three test leads"], links: [CAMPAIGN] },
  "Write the campaign brief": { key: "AUT-3", by: "DV", on: "09-21", start: "10-01", prio: "high", est: 3, labels: ["Campaign"], near: ["AUT-1", "AUT-4", "AUT-8"],
    text: `One page that everyone who writes, draws or buys an ad for the campaign works from.

## For whom
Heads of customer service at companies with 10 to 50 support people. They have too many questions and cannot hire.

## What we say
**“Your help pages can already answer half of it.”** We show the assistant at work and say what it does not do. We do not promise fewer people.

## Goal by December 4
- 150 sign-ups for the webinar
- 20 requests for a demo

## Still open
The second customer story. Tidewater Travel said yes; Kestrel Insurance needs until Friday.

## Accepted when
- someone who was not in the room can say who it is for and what we promise
- @DV and @LH have read it`,
    steps: ["x For whom", "x What we say", "x Goals", "Second customer story", "Agreed with Sales"] },
  "Write two versions of the landing page": { key: "AUT-4", by: "DV", on: "09-22", start: "10-05", review: "10-14", prio: "medium", est: 3, labels: ["Campaign", "Copy"], near: ["AUT-3", "AUT-7"],
    text: `The same page with two different beginnings, to see which one makes more people ask for a demo.

## Version A: the time
> Half of your customers’ questions are already answered on your help pages. Let them find it.

## Version B: the team
> Give your support team the difficult questions. The assistant takes the rest.

Everything under the first picture stays the same, or we would not know what made the difference.

## Accepted when
- both say within one screen what it is and what it costs
- @MN has checked that we promise nothing the assistant cannot do
- each is shown to at least 400 people before we decide`,
    steps: ["x Version A", "x Version B", "x Same rest of the page", "Checked by Pre-sales"] },
  "Sort contacts into three lead groups": { key: "AUT-5", by: "HL", on: "09-28", start: "10-12", prio: "medium", est: 3, labels: ["Leads", "Data"], near: ["AUT-2", "AUT-6"],
    text: `2,340 contacts got the same newsletter until now. The webinar invitation should say something different to someone we know than to someone who once left a card at a fair.

## Three groups
1. **Customers** who have no assistant yet: 310
2. **In talks**: a call or an offer in the last six months: 185
3. **Know us**: everyone else who agreed to get mail

People who did not agree, or not clearly, are in no group. They get no mail.

## Accepted when
- each contact is in one group at most
- @HL can use the groups in the mail tool without a new export`,
    steps: ["x Take out people who did not agree", "Customers without an assistant", "In talks", "Send the groups to the mail tool"] },
  "Send the webinar invitations": { key: "AUT-6", by: "DV", on: "09-28", start: "10-13", prio: "high", est: 2, labels: ["Campaign", "Webinar"], parent: "AUT-8", near: ["AUT-5"],
    text: `Three mails to about 1,900 people. The webinar is on November 5, and past webinars filled up in the last week.

## When
1. October 20: invitation
2. October 27: reminder with one example conversation, only to those who did not sign up
3. November 4: “tomorrow” with the link, only to those who did

## Accepted when
- each of the three groups has its own first sentence (AUT-5)
- the link to stop getting mail works with one click
- it was read on a phone, in light and dark`,
    steps: ["x Text of the first mail", "x Sign-up page", "First sentence for each group", "Test on phones", "Text of the reminder"] },
  "Review the ad results": { key: "AUT-7", by: "DV", on: "09-28", start: "10-01", review: "10-08", prio: "medium", est: 2, labels: ["Campaign", "Budget"], near: ["AUT-1", "AUT-2"],
    text: `The first week of ads, October 1 to 7.

## What it cost us
- Search: $2,040 for 17 requests, **$120 each**
- Social: $1,710 for 9 requests, **$190 each**

The first week says little, but the two are far apart. On social, seven of the nine came from one picture: the one with a real conversation in it.

## Proposal
Stop the other two pictures and give the good one another week. If it stays above $150 by October 30, move $2,500 to search.

## Accepted when
- the numbers of the first four weeks are here
- @DV and @HL agree on where the money goes in November`,
    steps: ["x First week", "x Compare pictures", "Numbers up to October 30", "Decide on November"] },
  "Hold the Support Assistant webinar": { key: "AUT-8", by: "DV", on: "10-06", start: "", prio: "high", est: 5, labels: ["Webinar"], near: ["AUT-3", "SUP-5"],
    text: `November 5, 11:00 to 11:40. We show the assistant with a customer’s help pages, live, and answer questions.

## Forty minutes
1. The problem, told by Tidewater Travel: 5
2. The assistant answers, and hands over: 15
3. What it takes to start: 5
4. Questions: 15

@MN shows it, @HL leads through, @LH answers in the chat.

## Accepted when
- the live part has a recording as a spare
- there are answers ready for “Where does our data go?” and “What if it is wrong?”
- everyone who signed up has the recording the next day`,
    steps: ["Agree on roles", "Rehearse on November 3", "Spare recording", "Hold it", "Send the recording"], log: [["10-13", "HL", "due", "2026-10-29", "2026-11-05"]] },
  "Draft the year-end offer": { key: "AUT-9", by: "HL", on: "10-06", start: "", prio: "medium", est: 2, labels: ["Pricing", "Campaign"], near: ["SUP-6"],
    text: `Some companies have budget left in December that is gone in January. We offer something that is worth signing for before the year ends, without teaching people to wait for discounts.

## The idea
Sign by December 18 and the **setup costs $14,500** instead of $18,500. The monthly price stays as it is. Setup starts in January.

## Not possible
- together with another discount
- for more than eight customers, because Delivery has no more room in January

## Accepted when
- @SB has checked the margin (AUT-10)
- the end date is on every page, and we keep to it`,
    steps: ["Terms on half a page", "Room in January agreed with Delivery", "Text for mail and page", "Tell the sales team"] },
  "Check the margin of the year-end offer": { key: "AUT-10", by: "DV", on: "10-06", start: "", prio: "medium", est: 1, labels: ["Pricing", "Budget"], parent: "AUT-9", near: ["SUP-6"],
    text: `Setup for $14,500 instead of $18,500 is $4,000 less for the same work. Is it still worth it?

## To work out
- setup takes 13 days, which costs us **$9,100**
- what is left of $14,500: $5,400, or 37%
- after how many months a customer has paid back the ad that brought them, at $120 to $190 a request and one deal in six requests

## Accepted when
- the answer is yes, no, or yes up to a number of customers
- it says what happens if setup takes 16 days instead of 13`,
    steps: ["Cost of setup from three projects", "Margin at 13 and at 16 days", "Answer to Dao"] },

  /* Brightwater Clinics */
  "Agree on the scope with Brightwater": { key: "BRI-1", by: "DV", on: "09-14", start: "09-14", prio: "high", est: 3, labels: ["Google Workspace", "Contract"], near: ["BRI-3", "BRI-4"],
    text: `Brightwater runs 14 clinics with 620 people. Mail is on an old server that failed twice this year. They move to Google Workspace: mail, calendars and shared files.

## In
- 620 accounts, mail of the last five years, all calendars
- shared files of the 14 clinics
- training for managers (BRI-6)

## Not in
- **patient records**. They stay in the clinic system, and we do not touch them
- printers and phones

## Accepted when
- the list was signed by both sides
- it says who decides when something new comes up`,
    steps: ["x Count accounts and mail", "x List of what is in and not in", "x Signed by Brightwater"] },
  "Test sign-in at the pilot clinic": { key: "BRI-2", by: "TA", on: "09-30", start: "10-07", review: "10-12", prio: "high", est: 2, labels: ["Security", "Google Workspace"], near: ["BRI-3"],
    text: `The pilot group is the clinic at Eastgate, 40 people. Nurses share computers and change rooms every few minutes, so signing in has to be quick **and** safe.

## Tried on October 8 and 9
- first sign-in with a new password
- second step: a key on the badge for nurses, the phone for everyone else
- signing in at a shared computer after someone else
- a lost phone

## Found
Signing out the last person took four clicks. With the setting for shared computers it is one.

## Accepted when
- all 40 have signed in once on their own
- the front desk knows what to do about a lost phone or key`,
    steps: ["x First sign-in", "x Keys for 22 nurses", "x Shared computers", "Note for the front desk"], links: [TWOSTEP],
    log: [["10-07", "TA", "who", "TA", "LH"]] },
  "Move the pilot group to Google Workspace": { key: "BRI-3", by: "LH", on: "09-30", start: "10-05", prio: "high", est: 8, labels: ["Google Workspace", "Data"], near: ["BRI-1", "BRI-2"],
    text: `Mail, calendars and files of the 40 people at Eastgate. What goes wrong here must not go wrong for the other 580.

## Order
1. Copy old mail in the background, **nobody notices**
2. Change over on a Friday evening, October 23
3. Copy what arrived in between
4. Two of us are at the clinic on Monday morning

## Accepted when
- each person finds a mail from last year and next week’s calendar
- no appointment is lost or shown an hour off
- the old server still gets a copy for 30 days

**So far:** mail of 31 of 40 people is copied.`,
    steps: ["x Accounts for 40 people", "x Start copying mail", "Finish the last nine mailboxes", "Change over on October 23", "Monday morning at the clinic", "What we learned, for the other clinics"], links: [IMPORT, WORKSPACE] },
  "Design the support plan": { key: "BRI-4", by: "LH", on: "10-01", start: "10-07", prio: "medium", est: 3, labels: ["Support", "Pricing"], near: ["BRI-1", "BRI-6"],
    text: `What Brightwater gets from us once everyone has moved: who they call, how fast we answer and what it costs.

## Proposed
- **Nobody can work:** answer in 1 hour, day and night
- **One clinic or one important thing:** answer in 4 working hours
- **A question:** answer in 8 working hours

Working hours are 7:00 to 19:00, because clinics open early. The plan costs **$3,100 a month** for all 14 clinics.

## Accepted when
- each kind has two examples from a clinic, so nobody has to guess
- @TA can tell how the due time is worked out
- @LH has enough people for the night duty`,
    steps: ["x Three kinds of requests", "x Answer times", "Examples from a clinic", "Night duty with Linh", "One page for the clinics"] },
  "Set up monthly billing for Brightwater": { key: "BRI-5", by: "TA", on: "10-01", start: "", prio: "medium", est: 2, labels: ["Billing"], parent: "BRI-4", near: ["BRI-1"],
    text: `One invoice a month instead of one per clinic, the first on December 1.

## On the invoice
- 620 licenses at $14: **$8,680**
- support plan (BRI-4): **$3,100**
- together **$11,780 a month**

Brightwater wants to see the share of each clinic, as each has its own budget. New people count from the month they start.

## Accepted when
- a trial invoice for October was accepted by Brightwater
- the number of licenses comes from Google and is not typed in by hand
- it says on it whom to ask`,
    steps: ["Number of people per clinic", "Trial invoice for October", "Accepted by Brightwater", "Repeat it every month"] },
  "Train the clinic managers": { key: "BRI-6", by: "TA", on: "10-06", start: "", prio: "medium", est: 3, labels: ["Training", "Google Workspace"], near: ["BRI-3", "BRI-4"],
    text: `Fourteen managers, two groups, 60 minutes each. They are the first person their team asks, so they should know the answer to the ten most common questions.

## In the hour
1. Shared calendars for rooms and doctors
2. Sharing a file with one clinic, and **not with the whole world**
3. Someone is ill: who reads their mail?
4. When to call us, and what to say

Everybody does it on their own computer; we show nothing on slides.

## Accepted when
- all 14 were there, or have a new date
- each has shared a file and taken the access back`,
    steps: ["Two dates in November", "Ten most common questions from Eastgate", "Exercises", "Hold both groups"], links: [WORKSPACE] },

  /* Orchard Foods ERP */
  "List the systems Orchard uses today": { key: "ORC-1", by: "TA", on: "10-05", start: "10-06", prio: "high", est: 2, labels: ["Oracle", "Discovery"], near: ["ORC-2"],
    text: `Orchard Foods sells food to restaurants and shops, and moves to Oracle NetSuite in spring. Before anything can be copied we need to know where it is today.

## Found so far
1. Accounting from 2009: customers, invoices
2. An order database that a former colleague built
3. A price list in a spreadsheet, **changed every Friday**

Someone in the warehouse mentioned a fourth: a list of allergies per customer. That one we must not miss. The call is on Friday.

## Accepted when
- each system has an owner, a number of records and a way to get data out
- it is clear which one is right when two disagree`,
    steps: ["x Accounting", "x Order database", "x Price list", "Allergy list in the warehouse", "Who is right when two disagree"] },
  "Map customer fields to NetSuite": { key: "ORC-2", by: "TA", on: "10-05", start: "10-08", review: "10-14", prio: "high", est: 3, labels: ["Oracle", "Data"], parent: "ORC-4", near: ["ORC-1"],
    text: `For each of the 34 fields a customer has today: where it goes in NetSuite, how it changes, or why it stays behind.

## Decisions
- phone numbers get a country code; 212 without one are taken as local
- \`payment_days\` was a number. It becomes one of four terms: 7, 14, 30 or 60 days
- eleven fields are empty for everyone and stay behind
- **allergies become a field of their own**, not a line in the notes

## Accepted when
- the accountant at Orchard has gone through the sheet
- each rule has one example before and after`,
    steps: ["x All 34 fields", "x Rules with examples", "Checked by Orchard’s accountant"], files: ["sample-fields"], links: [NETSUITE] },
  "Write the NetSuite import script": { key: "ORC-3", by: "TA", on: "10-05", start: "10-09", review: "10-14", prio: "medium", est: 5, labels: ["Oracle", "Data"], parent: "ORC-4", near: ["ORC-2"],
    text: `Takes the files from the old systems, applies the rules of ORC-2 and writes files that NetSuite can import.

## It must
- stop with a clear message when a file is not as expected, and change nothing
- give the same result when it runs twice; **nobody is there two times**
- write down each record it left out, and why

Run it with \`import.py --check\` to see what would happen without doing it.

## Accepted when
- 200 test customers come out as expected
- @TA can run it without asking @NR`,
    steps: ["x Customers", "x Orders", "x Check without doing it", "Invoices", "Note on how to run it"], links: [CSV] },
  "Run a trial import into NetSuite": { key: "ORC-4", by: "TA", on: "10-06", start: "", prio: "medium", est: 5, labels: ["Oracle", "Data"], near: ["PAR-4"],
    text: `Everything once, into a test account that is emptied afterwards. We want to find the surprises now, not on the weekend of the real move.

## What goes in
- 3,812 customers
- 11,406 orders of the last two years
- 9,270 invoices

## We write down
- how long each part takes: the real move has **one weekend**
- each error, with its number and an example

## Accepted when
- the three numbers are the same in the old and the new system, or we can explain why not
- it takes less than ten hours
- Orchard’s accountant has opened 20 customers of their own choice`,
    steps: ["Empty test account", "Customers", "Orders", "Invoices", "Twenty customers checked by Orchard"], links: [NETSUITE] },
  "Check the opening balances": { key: "ORC-5", by: "NR", on: "10-06", start: "", prio: "high", est: 3, labels: ["Oracle", "Finance"], blocked: ["ORC-4"],
    text: `What each customer owes must be the same to the cent before and after. If it is not, Orchard sends wrong reminders on the first day.

## How
1. Total of all open invoices, old and new
2. The 50 customers who owe the most, one by one
3. Another 50 chosen by chance

Credit notes are the likely trouble: the old system keeps them as **invoices with a minus**.

## Accepted when
- the totals are equal
- each difference above $0 has a reason and someone who fixes it
- Orchard’s accountant has signed`,
    steps: ["Totals", "The 50 largest", "Fifty by chance", "Signed by Orchard"] }
};
