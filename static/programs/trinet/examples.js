/* Ready-made queries for File > Open Query, in the format that Save Query As writes.
   These were made for this site. The first asks what his picture of February 2008 shows. */
var EXAMPLES = [
	['Releases by chemical', 'The query in his picture from February 2008', ['GROUPING variables=Chemical', 'Releases=Total Air Releases', 'Releases=5.3 Surface Water Discharges', 'Releases=Underground Injection',
		'Releases=Total On-site Land Releases', 'Releases=Total On-site Releases', 'Releases=Total Off-site Releases', 'Releases=Total On and Off-Site Releases']],
	['The states compared', 'How many plants, how many forms, how many pounds', ['GROUPING variables=State', 'Counts=Facility count', 'Counts=Active Form count', 'Counts=Chemical count', 'Releases=Total On and Off-Site Releases']],
	['Cuyahoga County, Ohio', 'The plants in his user guide, ready to map', ['GROUPING variables=TRIF ID', 'GROUPING variables=TRI Industry', 'GROUPING variables=Name', 'GROUPING variables=Address', 'GROUPING variables=County', 'GROUPING variables=State', "where=county='Cuyahoga, OH'"]],
	['Chesapeake Bay by industry', 'Who works in the watershed of the bay', ['GROUPING variables=TRI Industry', 'Counts=Facility count', 'Releases=Total Air Releases', 'Releases=5.3 Surface Water Discharges', 'Releases=Total On and Off-Site Releases', 'Large Aquatic Ecosystem=Chesapeake Bay Program']],
	['Pounds and hazard', 'Two ways to rank an industry: by weight and by toxicity', ['GROUPING variables=TRI Industry', 'Releases=Total Air Releases', 'Hazard=Total Air Releases (Toxicity x Pounds)']],
	['Ideas that cut waste', 'What companies did to make less waste, by industry', ['GROUPING variables=TRI Industry', 'P2 Counts=Number of 8.10 Source Reduction Activities', 'P2 Counts=Good Operating Practices Count', 'P2 Counts=Process Modifications Count', 'P2 Counts=Raw Material Modifications Count']],
	['All waste, managed', 'Recycled, burned for energy, treated or released', ['GROUPING variables=TRI Industry', 'Waste Quantities=Total Production related Waste Managed (8.1-8.7)', 'Waste Quantities=Recycled', 'Waste Quantities=Energy Recovery', 'Waste Quantities=Treated', 'Waste Quantities=8.1 Quantity Released On- and Off-site']]
];
