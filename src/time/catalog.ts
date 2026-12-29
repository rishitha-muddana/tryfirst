/** Typical home-kitchen timings: the least and the most each stage usually takes, in minutes. */
export interface Dish { id: string; words: string[]; /** Words for one kind of it. Two different ones are two dishes. */ kinds?: string[]; stages: { name: string; minutes: readonly [number, number]; uses: readonly string[] }[] }
type Stage = [name: string, least: number, most: number, uses?: string]
const dish = (id: string, words: string, ...stages: Stage[]): Dish => ({
  id, words: [id, ...words.split(',').map((w) => w.trim()).filter(Boolean)],
  stages: stages.map(([name, a, b, uses]) => ({ name, minutes: [a, b], uses: uses ? uses.split('+') : [] })),
})

export const dishes: Dish[] = [
  dish('turkey', 'roast turkey,whole turkey', ['Prep the turkey', 20, 30, 'you'], ['Roast the turkey', 180, 240, 'oven'], ['Rest the turkey', 20, 40]),
  dish('roast chicken', 'whole chicken,chicken', ['Prep the chicken', 10, 20, 'you'], ['Roast the chicken', 70, 95, 'oven'], ['Rest the chicken', 10, 15]),
  dish('ham', 'glazed ham,baked ham', ['Glaze the ham', 5, 15, 'you'], ['Bake the ham', 90, 140, 'oven'], ['Rest the ham', 10, 20]),
  dish('salmon', 'fish,baked salmon', ['Prep the salmon', 5, 10, 'you'], ['Bake the salmon', 12, 20, 'oven']),
  dish('steak', 'steaks', ['Cook the steak', 8, 15, 'you+burner'], ['Rest the steak', 5, 10]),
  dish('meatloaf', '', ['Mix the meatloaf', 15, 20, 'you'], ['Bake the meatloaf', 55, 75, 'oven'], ['Rest the meatloaf', 10, 15]),
  dish('lasagna', 'lasagne', ['Make the lasagna sauce', 20, 35, 'you+burner'], ['Layer the lasagna', 10, 15, 'you'], ['Bake the lasagna', 45, 60, 'oven'], ['Rest the lasagna', 10, 15]),
  dish('pizza', 'pizzas,homemade pizza', ['Top the pizza', 10, 20, 'you'], ['Bake the pizza', 10, 18, 'oven']),
  dish('pasta', 'spaghetti,noodles', ['Boil the pasta', 12, 20, 'burner'], ['Finish the pasta sauce', 10, 20, 'you+burner']),
  dish('curry', 'chicken curry', ['Chop for the curry', 10, 20, 'you'], ['Simmer the curry', 30, 45, 'burner']),
  dish('chili', 'chilli', ['Brown the chili meat', 15, 20, 'you+burner'], ['Simmer the chili', 45, 75, 'burner']),
  dish('soup', 'vegetable soup', ['Chop for the soup', 10, 20, 'you'], ['Simmer the soup', 30, 45, 'burner']),
  dish('mashed potatoes', 'mash,mashed potato', ['Peel the potatoes', 10, 20, 'you'], ['Boil the potatoes', 20, 30, 'burner'], ['Mash the potatoes', 5, 10, 'you']),
  dish('roast potatoes', 'roasted potatoes', ['Cut the potatoes', 10, 15, 'you'], ['Roast the potatoes', 40, 55, 'oven']),
  dish('baked potatoes', 'baked potato,jacket potatoes', ['Scrub the potatoes', 3, 6, 'you'], ['Bake the potatoes', 50, 70, 'oven']),
  dish('sweet potatoes', 'yams,sweet potato casserole', ['Peel the sweet potatoes', 10, 20, 'you'], ['Bake the sweet potatoes', 35, 50, 'oven']),
  dish('stuffing', 'dressing', ['Mix the stuffing', 15, 25, 'you'], ['Bake the stuffing', 30, 45, 'oven']),
  dish('green beans', 'beans,string beans', ['Trim the green beans', 5, 10, 'you'], ['Cook the green beans', 8, 12, 'burner']),
  dish('roasted vegetables', 'roast vegetables,roasted veggies,veggies,vegetables,brussels sprouts,carrots', ['Chop the vegetables', 10, 20, 'you'], ['Roast the vegetables', 30, 45, 'oven']),
  dish('corn', 'corn on the cob', ['Boil the corn', 10, 15, 'burner']),
  dish('rice', '', ['Cook the rice', 20, 25, 'burner']),
  dish('mac and cheese', 'macaroni and cheese,mac & cheese,macaroni', ['Boil the macaroni', 10, 14, 'burner'], ['Make the cheese sauce', 10, 15, 'you+burner'], ['Bake the mac and cheese', 20, 30, 'oven']),
  dish('gravy', '', ['Make the gravy', 10, 15, 'you+burner']),
  dish('salad', 'side salad,green salad', ['Make the salad', 10, 15, 'you']),
  dish('garlic bread', '', ['Butter the garlic bread', 4, 8, 'you'], ['Bake the garlic bread', 10, 15, 'oven']),
  dish('rolls', 'dinner rolls,bread rolls,biscuits', ['Bake the rolls', 12, 18, 'oven']),
  dish('cornbread', '', ['Mix the cornbread', 8, 12, 'you'], ['Bake the cornbread', 20, 28, 'oven']),
  { ...dish('apple pie', 'pie,pies,pumpkin pie,pecan pie,cherry pie', ['Make the pie', 25, 40, 'you'], ['Bake the pie', 45, 60, 'oven'], ['Cool the pie', 30, 60]), kinds: ['apple pie', 'pumpkin pie', 'pecan pie', 'cherry pie'] },
  dish('cake', 'chocolate cake,birthday cake', ['Mix the cake', 15, 25, 'you'], ['Bake the cake', 28, 38, 'oven'], ['Cool the cake', 40, 60], ['Ice the cake', 10, 20, 'you']),
  dish('cookies', 'chocolate chip cookies', ['Mix the cookies', 12, 20, 'you'], ['Bake the cookies', 22, 30, 'oven']),
  dish('brownies', '', ['Mix the brownies', 10, 15, 'you'], ['Bake the brownies', 25, 35, 'oven'], ['Cool the brownies', 15, 30]),
]

/** Typical stops: minutes inside, and hours when they’re usually open. */
export interface Stop { id: string; words: string[]; minutes: readonly [number, number]; opens?: number; closes?: number }
const stop = (id: string, words: string, least: number, most: number, opens?: number, closes?: number): Stop => ({
  id, words: [id, ...words.split(',').map((w) => w.trim()).filter(Boolean)], minutes: [least, most], opens: opens && opens * 60, closes: closes && closes * 60,
})
export const stops: Stop[] = [
  stop('bank', 'the bank,credit union', 10, 20, 9, 17),
  stop('post office', 'mail a package,mail a letter,usps', 10, 25, 9, 17),
  stop('grocery store', 'groceries,grocery shopping,grocery run,supermarket,grocery', 30, 50, 7, 22),
  stop('pharmacy', 'drugstore,prescription,prescriptions', 5, 15, 9, 21),
  stop('dry cleaner', 'dry cleaning,dry cleaners', 5, 10, 8, 18),
  stop('library', 'return library books,library books', 10, 20, 10, 18),
  stop('school', 'pick up the kids,pick up my kids,pick up kids,school pickup,pick up my son,pick up my daughter,get the kids', 5, 10),
  stop('haircut', 'barber,hair salon,salon', 30, 50, 9, 19),
  stop('gas station', 'get gas,gas,fill up', 5, 10),
  stop('hardware store', 'home depot,lowes', 15, 30, 7, 21),
  stop('gym', 'workout,the gym', 45, 75, 5, 23),
  stop('dentist', "dentist appointment,doctor,doctor's appointment", 40, 60, 8, 17),
  stop('vet', "vet appointment,the vet's", 25, 45, 8, 18),
  stop('car wash', 'wash the car', 10, 20, 8, 19),
  stop('coffee shop', 'coffee,cafe', 5, 15, 6, 20),
  stop('bakery', 'pick up a cake,pick up the cake', 5, 10, 7, 18),
  stop('mall', 'clothes shopping,buy a gift,gift shopping', 30, 60, 10, 20),
  stop('return a package', 'return an order,returns,ups store,ups', 5, 15, 9, 19),
  stop('dmv', '', 40, 90, 9, 17),
  stop('lunch', 'get lunch,grab lunch', 25, 45),
]
