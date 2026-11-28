/* help.js - ready-made questions and answers for the Help page.
   To add a question, copy one { q: '...', a: '...' } line and edit it. */

const FAQ = [{
    group: 'Getting started',
    items: [{
        q: 'What is Micro-Influencer Marketplace?',
        a: 'A web app where small brands find micro-influencers (about 1,000 to 10,000 followers), agree on work, and track it until the content is approved.'
    }, {
        q: 'Is it free to use?',
        a: 'Yes. This prototype is free and has no transaction fees. Payments are not real; payment status is only simulated.'
    }, {
        q: 'How is the match score calculated?',
        a: 'Each creator gets a score from 0 to 100 for every campaign, based on niche, follower range, engagement rate and past rating. The admin sets how much each factor counts, and the score page shows a short reason.'
    }, {
        q: 'Can I register as an admin?',
        a: 'No. Only brands and creators can register. Admin accounts are created by the system.'
    }]
}, {
    group: 'For brands',
    items: [{
        q: 'How do I create a campaign?',
        a: 'Go to Campaigns, fill in the Create Campaign form, then choose Save as Draft or Publish Now.'
    }, {
        q: 'What is the difference between Save as Draft and Publish Now?',
        a: 'Draft keeps the campaign private so you can publish it later. Publish Now makes it visible to creators immediately, after you confirm.'
    }, {
        q: 'What should I write in "Required content"?',
        a: 'Describe exactly what the creator must deliver. Example: "1 Instagram reel (30 sec) showing the product, tag @ourbrand and use #WinterGlow in the caption."'
    }, {
        q: 'How do I choose a creator?',
        a: 'Open your campaign and click Applicants. Creators are sorted by match score. Accept the one you want or reject the others.'
    }, {
        q: 'How many revisions can I ask for?',
        a: 'Up to 3 revision rounds per application. After that you can approve the content or raise a dispute.'
    }]
}, {
    group: 'For creators',
    items: [{
        q: 'Why can I not apply to campaigns?',
        a: 'Only approved creators can apply. After you create or change your profile, it stays Pending until an admin approves it.'
    }, {
        q: 'How do I submit my content?',
        a: 'Open My Applications. When your application is Accepted (or a revision is requested), click Submit content and paste your link or description.'
    }, {
        q: 'Why did my profile become Pending again?',
        a: 'Any change to your profile needs a new admin approval. This keeps the platform trusted.'
    }]
}, {
    group: 'Account and problems',
    items: [{
        q: 'I forgot my password. What do I do?',
        a: 'On the Login page click "Forgot password?", enter your email, then use the reset code to set a new password.'
    }, {
        q: 'How do I report a problem with a collaboration?',
        a: 'Use the Dispute button on the application. The admin will review it and add a resolution note.'
    }]
}];