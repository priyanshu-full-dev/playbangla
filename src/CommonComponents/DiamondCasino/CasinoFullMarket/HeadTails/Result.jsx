export default function Result({ history }) {
  const items = Array.isArray(history) ? history.slice(0, 10) : [];

  return (
    <div className="w-full overflow-x-auto no-scrollbar bg-black px-[5px] py-[5px] pb-[80px] text-white">
      <div className="flex items-center flex-nowrap min-w-max">
        <h5 className="text-white text-[1.07375rem] font-bold whitespace-nowrap m-0">
          Recent Result
        </h5>

        <ul className="flex items-center p-0 m-0 list-none">
          {items.map((item, i) => {
            const winStr = String(item?.result || item?.winner || "").toUpperCase();
            const isHead =
              winStr.startsWith("HEAD") || winStr === "H" || winStr === "1";

            return (
              <li
                key={`${item?.roundId || item?.mid || "res"}-${i}`}
                className={`ml-[10px] w-[40px] h-[40px] font-bold text-[16px] rounded-[25px] flex items-center justify-center border-2 cursor-pointer
                ${
                  isHead
                    ? "border-[#533668] text-[#cc85ff] bg-[#1f1426]"
                    : "border-[#273c68] text-[#6198ff] bg-[#0f1626]"
                }`}
              >
                {isHead ? "H" : "T"}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
