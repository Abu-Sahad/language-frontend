/** Every page comes in with a short, soft fade; mounted anew on each navigation. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-fade">{children}</div>;
}
