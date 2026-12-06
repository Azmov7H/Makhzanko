import { CustomersClient } from "./_components/CustomersClient";

export default function Page() {
    return (
        <div className="max-w-7xl mx-auto pb-20 px-0">
             <CustomersClient customers={[]} />
        </div>
    );
}
