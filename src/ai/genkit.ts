import { genkit } from 'genkit';
import { vertexAI } from '@genkit-ai/vertexai';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

// Hardcode service account credentials and project ID
const serviceAccount = {
  type: 'service_account',
  project_id: 'studio-9757870786-5bd3b',
  private_key_id: '5b0a97f5e157de943d320130890cfb8acd78614f',
  private_key:
    '-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQCYKQfWys2dA15V\nvnbEG0VeF+d8pWw1ljzccbYl3c9k2ut4Z3NWhezM0FLQ9kt9o/AWENlM7P23FD/h\nlP0dmZHcytvnJSL2y7YTMkVe/Stvze7q6q1dCKn3zPP7Ne9/5c8+v0ET/6XlliP/\nInIwzsW8xb/8rGgK9mcMANZ1rGq0Yqnw+LOefi9prKLGW0bq6aylNsV3J9fdRSzJ\no8Ub9jPDiKzZ4YwBmpgtJcRF1IEfmmMlZ0UT/p0Q1I4mIkcpznd+uECcQ2mEqlOT\nq9PAry8SRhVOmEyseR1yKgvTIbJUZ81vUADsQm574KVHlKEn8mtpH5JIloY4Jx2j\nLK6aMDzRAgMBAAECggEADBfCtDrk8XQZlLXw6XADaNF8h8b73RxmFN0CrWq991WA\nvk52d6toIPTziADzCfaz94T6SCdTmK/Gze5R2X7hfUswA+RLLZMOEuN9aOm1AIs8\n0DW7dnfgTj3fLBliwebpPCLmEKlSLXdrv/SkX6WnSHPs6K9pC2n+0ZDlem+sAU7w\nqBn0F/AvZ3PnFiBGH7xROiUQXTgcc3mHv+nc6WzXcFd3sk3yuo11y3foNuY698Y8\nGtz42VKnPnyZQRA7lfDnQ3GOn4SdrWiirVCNvPxDgmkrh4tDp3Kf6fuppup68i25\nzbMBLvRtge8RIk6lF/QjaeK4e67coQeywCButQP0uQKBgQDQrBYicDpPhIPUISuM\nn6VyA1/HjoHFFsG8U7vh44CQAvDtp1gmz9Tix7VW3P3mpJYqISpewfbunZOk07Vu\ng7lVeb211tvWiQCIokoK30a666Y/KCUfYCHFFmGnXoixosMTNF9wMwzD23CshZKP\nv8b98NK6biG3L/bLoDCYHgbkvQKBgQC6q8Bfl+AuQjw4PliVgSNl/BcbrhZTFaWD\nm4AXKIwCgV2GvBoEz3ZQRdNVaLfXgCSLiQnfAdD/kOxvP7ldvVTMFmMCDjWN0jCC\nha6arVuNTqxS29/QcVAtDTyTztsd5/I9EoXdknlADQHMNYwJwllqE842q1QiBx2t\ntdvUKLh7pQKBgQDJKt073g2Y0xtzyXZ+XvnUbERN0ahxJHso32BlaDlsnClAMu/c\nmseUyQqc7vcm/sx1WPvL1hoD9416fU6PeBWXvYGSZ8wPiowlLK9Mw+sgEEV45W7E\nTJzBr8382DnXZh3Byd+n/s7zkf2RlEOyqSNhdGTyrXF7dJXrwEaYn3nt0QKBgEOa\nK6Ly55cZGaHswjvydpVahCvcEe2o6zYMPIkmf/3wR6ShvnJ7h4duoihOMjXzDEkU\nKeT/TWcgXt+zHjhadrkqalS2PKLNug+qxh7yJTO5iCLByf486yJFpuiIg0YDV/DS\nInSptQuDKmGACuUF40fNQGMADQn9tbvRHnlo/daZAoGBAIqk9+27RchsxVTeH+3+\ny1jChSQ4c6blPB+KLXp76soQxOUyv+Vs2d2H4V+SHqKti5NsDIUi177lyOW0a3Si\nFJZhEXR2tEzsXp8HuRtV8L6RccFXclGV58SHy5ifmyxZMCncHrr4tBMQo0kr/j9p\nW+P7PdHnalEZ+gbM4R0fAmR9\n-----END PRIVATE KEY-----'.replace(
      /\\n/g,
      '\n'
    ),
  client_email:
    'firebase-adminsdk-fbsvc@studio-9757870786-5bd3b.iam.gserviceaccount.com',
};

// Write credentials to a temporary file and set the environment variable.
const tempCredentialsPath = path.join(os.tmpdir(), 'google-credentials.json');
fs.writeFileSync(tempCredentialsPath, JSON.stringify(serviceAccount));
process.env.GOOGLE_APPLICATION_CREDENTIALS = tempCredentialsPath;
process.env.GCLOUD_PROJECT = serviceAccount.project_id;

export const ai = genkit({
  plugins: [vertexAI({ location: 'us-central1' })],
  model: 'vertexai/gemini-2.5-flash',
});
