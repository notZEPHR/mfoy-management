import {ServerClient} from "postmark";

const postmarkClient = new ServerClient(process.env.POSTMARK_SERVER_TOKEN!);

export const sendEmail = ({
                              from,
                              to,
                              subject,
                              html,
                              text
                          }: {
    from: string,
    to: string,
    subject: string,
    html: string,
    text: string
}) => {
    return postmarkClient.sendEmail({
        From: from,
        To: to,
        ReplyTo: process.env.POSTMARK_MAIN_EMAIL!,
        Subject: subject,
        HtmlBody: html,
        TextBody: text,
        MessageStream: "broadcast"
    })
}