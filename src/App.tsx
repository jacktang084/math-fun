import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Numbers from './pages/Numbers';
import Compare from './pages/Compare';
import OddEven from './pages/OddEven';
import Arithmetic from './pages/Arithmetic';
import ClockMoney from './pages/ClockMoney';
import Multiplication from './pages/Multiplication';
import Sudoku from './pages/Sudoku';
import Exam from './pages/Exam';
import WrongAnswers from './pages/WrongAnswers';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/numbers" element={<Numbers />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/odd-even" element={<OddEven />} />
          <Route path="/arithmetic" element={<Arithmetic />} />
          <Route path="/clock-money" element={<ClockMoney />} />
          <Route path="/multiplication" element={<Multiplication />} />
          <Route path="/sudoku" element={<Sudoku />} />
          <Route path="/exam" element={<Exam />} />
          <Route path="/wrong-answers" element={<WrongAnswers />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
