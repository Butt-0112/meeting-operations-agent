import nodemailer from 'nodemailer'
import { marked } from 'marked';
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GOOGLE_APP_USER,
    pass: process.env.GOOGLE_APP_PASSWORD, // The 16-character App Password
  },
});

export const sendMailToParticipants = async (emailDraft:string, participants: string[])=>{
try {
  const html = await marked(emailDraft)
  const info = await transporter.sendMail({
    from: '"Meeting Operation Agent" <team@example.com>', // sender address
    to: participants.join(", "), // list of recipients
    subject: "Meeting Actions", // subject line
    text: emailDraft, // plain text body
    html: html, // HTML body
    
  });

  console.log("Message sent: %s", info.messageId);
  // Preview URL is only available when using an Ethereal test account
  console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));
} catch (err) {
  console.error("Error while sending mail:", err);
}
   
}