// Static content in English. Keys also preserve the original homepage fragments.
export const origin = 'https://utility-atlas.linshb0512.workers.dev';
export const tools = {
  api: {
    slug: 'api-token-cost', title: 'API token cost calculator', group: 'AI & APIs',
    summary: 'Price input and output tokens at separate rates per million.',
    fields: [['Input tokens', '100000', 'count'], ['Output tokens', '20000', 'count'],
      ['Input rate (USD per million)', '1'], ['Output rate (USD per million)', '4']],
    method: 'Multiply each token count by its own rate, add the two charges and divide by one million.',
    example: 'With 100,000 input tokens at $1 per million and 20,000 output tokens at $4 per million, the two charges are $0.10 and $0.08. The total is $0.18.',
    tip: 'For cached prompts, run the cached portion separately at its discounted rate. Check whether your provider bills reasoning tokens as output. Rates here are examples.',
    related: ['requests', 'subscription']
  },
  transfer: {
    slug: 'file-transfer-time', title: 'File transfer time calculator', group: 'Data & files',
    summary: 'Estimate upload or download time from file size and link speed.',
    fields: [['File size (GB)', '1'], ['Connection speed (Mbps)', '100', 'positive']],
    method: 'One decimal gigabyte contains 8,000 megabits. Multiply GB by 8,000 and divide by megabits per second. Durations of a minute or more round to the nearest second.',
    example: 'A 1 GB file takes 80 seconds at 100 Mbps. A transfer app might show the same speed as 12.5 MB/s because each byte contains eight bits.',
    tip: 'For a backup, use your measured upload speed. Network congestion and protocol overhead can make the transfer slower than the advertised rate.',
    related: ['video', 'size']
  },
  storage: {
    slug: 'cloud-storage-cost', title: 'Cloud storage cost calculator', group: 'Costs',
    summary: 'Estimate monthly and yearly costs for data stored in the cloud.',
    fields: [['Average stored data (GB)', '100'], ['Price per GB per month (USD)', '0.023']],
    method: 'Multiply average billable gigabytes by the monthly rate. Multiply by 12 for a year at the same usage and price.',
    example: 'Storing 100 GB at $0.023 per GB costs $2.30 a month or $27.60 a year. If you store 200 GB for just half a month, the average may also be 100 GB.',
    tip: 'Check whether the provider bills in GB or GiB, then enter data in the matching unit. Minimum retention periods, requests, retrieval, transfers and taxes can add charges.',
    related: ['egress', 'size']
  },
  size: {
    slug: 'data-size-converter', title: 'Data size converter', group: 'Data & files',
    summary: 'Convert decimal gigabytes to GiB, megabytes and bytes.',
    fields: [['Gigabytes (GB)', '1']],
    method: 'Multiply GB by 1,000,000,000 to get bytes. Divide bytes by 1,000,000 for MB or by 1,073,741,824 for GiB.',
    example: 'A drive labeled 500 GB holds 500,000,000,000 bytes. A system using binary units reports about 465.66 GiB before formatting.',
    tip: 'Compare drives using the same unit. Formatting and reserved partitions can also reduce usable capacity. The difference between GB and GiB alone does not indicate missing files.',
    related: ['transfer', 'storage']
  },
  subscription: {
    slug: 'subscription-cost', title: 'Subscription cost calculator', group: 'Costs',
    summary: 'Plan monthly and annual software spending across a team.',
    fields: [['Monthly price per seat (USD)', '10'], ['Paid seats', '1', 'seats']],
    method: 'Multiply the monthly price by the number of paid seats. Annual estimates use 12 unchanged months. Each result rounds independently to cents, with half cents rounded up.',
    example: 'At $10 per user, eight paid seats cost $80 a month or $960 a year. Removing two unused seats saves $240 over a full year.',
    tip: 'Compare the annual estimate with an upfront annual quote. Include any minimum seat commitment in your count. Taxes, prorating and discounts are excluded.',
    related: ['storage', 'api']
  },
  egress: {
    slug: 'bandwidth-cost', title: 'Bandwidth cost calculator', group: 'Costs',
    summary: 'Calculate data transfer charges after a free monthly allowance.',
    fields: [['Outgoing data (GB)', '350'], ['Included data (GB)', '100'], ['Price per extra GB (USD)', '0.09']],
    method: 'Subtract included data from outgoing traffic, with a minimum of zero billable GB. Multiply the remainder by the price per extra GB.',
    example: 'If visitors download 350 GB in a month and the first 100 GB are included, 250 GB are billable. At $0.09 per GB that costs $22.50.',
    tip: 'Use outbound traffic for the billing period. For tiered rates, split the excess across bands and calculate each separately with the allowance set to zero.',
    related: ['storage', 'transfer']
  },
  video: {
    slug: 'video-file-size', title: 'Video file size calculator', group: 'Data & files',
    summary: 'Predict export size from duration and audio and video bitrates.',
    fields: [['Duration (minutes)', '10'], ['Video bitrate (Mbps)', '8'], ['Audio bitrate (kbps)', '128']],
    method: 'Divide audio kbps by 1,000 and add video Mbps. Multiply the combined rate by seconds, then divide by eight to get decimal megabytes.',
    example: 'Ten minutes at 8 Mbps with 128 kbps audio uses 609.6 MB. Omitting audio saves 9.6 MB at these settings.',
    tip: 'Use average bitrate for variable-rate encoders. Enter zero for silent video. Extra tracks, metadata and container overhead can change the final size.',
    related: ['transfer', 'storage']
  },
  requests: {
    slug: 'api-request-volume', title: 'API request volume calculator', group: 'AI & APIs',
    summary: 'Turn daily user activity into a monthly request budget.',
    fields: [['Daily active users', '1000', 'count'], ['Average calls per user per day', '12'], ['Days in month', '30', 'days']],
    method: 'Multiply daily active users by average calls per user, then by calendar days. Divide daily requests by 86,400 to estimate average requests per second.',
    example: 'For 1,000 daily users making 12 calls each, expect 12,000 daily requests. A 30-day month totals 360,000 requests, while a 31-day month adds 12,000.',
    tip: 'Include automatic retries and background sync in the average. Size rate limits for measured peaks. The daily average smooths out bursts.',
    related: ['api', 'egress']
  }
};
