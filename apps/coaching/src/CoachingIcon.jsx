const paths = {
  soccer: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 8l4 3-1.5 4.5h-5L8 11l4-3ZM12 8V2m4 9 5.5-2M14.5 15.5l3.5 4.5m-8.5-4.5L6 20m2-9L2.5 9',
  graduation: 'm2 9 10-5 10 5-10 5-10-5Zm4 2v5c3 3 9 3 12 0v-5m4-2v6',
  briefcase: 'M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm4 0V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12a20 20 0 0 0 18 0m-9 1v3',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm3-2v4m8-4v4M3 10h18m-12 6 2 2 4-4',
  document: 'M6 3h8l4 4v14H6V3Zm8 0v5h4m-9 4h6m-6 4h6',
  chat: 'M21 11a9 8 0 0 1-9 8 10 10 0 0 1-4-.8L3 20l1.6-4.1A7.4 7.4 0 0 1 3 11a9 8 0 0 1 18 0ZM8 9h8m-8 4h5',
  profile: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm9.5 5.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM7.5 17a4.5 3 0 0 1 9 0',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z',
}

export default function CoachingIcon({ name }) {
  return (
    <svg
      className="coaching-icon"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}
