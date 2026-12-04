//======================================================================
//Insert

//Solo un registro

db.client.insertOne({
    client_id: 101,
    first_name: "Carlos",
    last_name: "Pérez",
    department_id: 1
})

//muchos registros
db.client.insertMany([
    {
        client_id: 102,
        first_name: "Laura",
        last_name: "Gómez",
        department_id: 2
    },
    {
        client_id: 103,
        first_name: "Andrés",
        last_name: "Díaz",
        department_id: 1
    }
])
//======================================================================
//Update

//Solo un registro

db.client.updateOne(
    { client_id: 101 },
    {
        $set: {
            first_name: "Pedro"
        }
    }
)

//muchos registros

db.client.updateMany(
    { department_id: 1 },
    {
        $set: {
            department_id: 2
        }
    }
)

//======================================================================
//Delete

//Solo un registro

db.client.deleteOne(
    {client_id: 101}
)

//Varios Registros

db.client.deleteMany(
    {department_id: 2}
)