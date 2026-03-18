import {BrowserRouter as Router, Routes, Route } from "react-router-dom";
import "./App.css";
import Header from "./components/Header.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Scholarships from "./pages/Scholarships.jsx";
import Apply from "./pages/Apply.jsx";
import ApplicationStatus from "./pages/ApplicationStatus.jsx";
import AdminPanel from "./pages/AdminPanel.jsx";


function App() {

  return (
    <>
      <Router>
        <Header />
        <Routes>
          <Route path="/" element={<Home/>}/>
          <Route path="/login" element = {<Login/>} />
          <Route path="/signup" element = {<Signup/>} />
          <Route path="/dashboard" element = {<Dashboard/>} />
          <Route path="/scholarships" element = {<Scholarships/>} />
          <Route path="/apply" element = {<Apply/>} />
          <Route path="/track" element = {<ApplicationStatus/>} />
          <Route path="/admin" element = {<AdminPanel/>} />
        </Routes>
      </Router>
    </>
  )
}

export default App
