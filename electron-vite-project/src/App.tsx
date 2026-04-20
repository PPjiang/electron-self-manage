import "./App.scss";
import InfiniteCalendar from "./components/InfiniteCalendar/InfiniteCalendar";

function App() {
    // const [count, setCount] = useState(0);

    return (
        <div className="page">
            <div className="page-left">
                <InfiniteCalendar />
            </div>
            <div className="page-right">right</div>
        </div>
    );
}

export default App;
