import { Outlet } from 'react-router-dom'
import Header from "../CasinoHeader"
import MobileBottomNavbar from '../CasinoBottomNav'

function DiamondCasinoPageLayout() {

    return (
        <div className="" style={{ display: "flex", flexDirection: "column" }}>
            <Header />
            <div className='h-[42px] w-full' />

            <div className='max-w-[1200px] mx-auto w-full pb-[74px]' style={{ height: "100%", overflowY: "auto" }}>

                <Outlet />
            </div>

            <div className='w-full mt-4' style={{ position: "fixed", bottom: 0, }} >
                <MobileBottomNavbar />
            </div>
        </div>
    )
}

export default DiamondCasinoPageLayout