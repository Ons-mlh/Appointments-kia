declare module "sib-api-v3-sdk" {
  export const ApiClient: {
    instance: {
      authentications: {
        "api-key": {
          apiKey: string;
        };
      };
    };
  };

  export class TransactionalEmailsApi {
    sendTransacEmail(payload: {
      sender: {
        email: string;
        name?: string;
      };
      to: Array<{
        email: string;
        name?: string;
      }>;
      subject: string;
      htmlContent?: string;
      textContent?: string;
    }): Promise<unknown>;
  }
}
