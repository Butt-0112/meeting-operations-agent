import { redirect } from "next/navigation"

const Home = () => {
  return redirect('/meetings')
}

export default Home