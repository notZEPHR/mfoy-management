import { ServerClient } from "postmark";

let postmarkClient: ServerClient | null = null;

const getPostmarkClient = () => {
    if (!postmarkClient) {
        postmarkClient = new ServerClient(process.env.POSTMARK_SERVER_TOKEN!);
    }
    return postmarkClient;
};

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
    return getPostmarkClient().sendEmail({
        From: from,
        To: to,
        ReplyTo: process.env.POSTMARK_MAIN_EMAIL!,
        Subject: subject,
        HtmlBody: html,
        TextBody: text,
        MessageStream: "broadcast"
    })
}