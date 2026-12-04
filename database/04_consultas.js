//-- ---------------------------------------------------------------------
//-- CONSULTA 1: Resumen financiero por organización  (4 tablas)
//-- Tablas: organization, department, client, garment_order
//-- Qué devuelve: una fila por organización, con cuántos clientes y pedidos
//-- tiene, cuánto se facturó, cuánto se ha pagado y cuánto falta.
//-- ---------------------------------------------------------------------

db.organization.aggregate([
    {
    
    //Organizaciones + departamentos
    $lookup:{
        from:"department",
        localField:"organization_id",
        foreignField:"organization_id",
        as: "dependencias"
        }
    
    },

    {
        $unwind:"$dependencias"
    },


    {
        $lookup:{
            from:"client",
            localField:"dependencias.department_id",
            foreignField:"department_id",
            as: "clientes"
        }
    },
    // + clientes


    {
        $unwind: "$clientes"
    },

    // + pedidos
    {
        $lookup:{
            from:"garment_order",
            localField: "clientes.client_id",
            foreignField: "client_id",
            as: "pedidos"
        }

    },


    {
        $unwind: "$pedidos"
    },


    {
    //Consulta
    
    //Agrupar
    $group:{
        _id: "$name",
        clientes:{$addToSet: "$clientes.client_id"},
        pedidos:{$sum:1},
        total:{$sum:"$pedidos.total_price"},
        pagado:{$sum:"$pedidos.amount_paid"},
        faltante:{$sum:"$pedidos.balance_due"}
        }
    },

    //Que quiero mostrar
    {
        $project:{
            _id: 0 ,
            Organizacion: "$_id",
            Clientes:{$size: "$clientes"},
            Pedidos: "$pedidos",
            Total: "$total",
            Pagado: "$pagado",
            Faltante: "$faltante"
        }
    },

    {

        $sort:{Faltante: -1}
        
    }


    

])


//----------------------------------------------------------------------------------------------

//-- ---------------------------------------------------------------------
//-- CONSULTA 2: Historial de abonos  (3 tablas)
//-- Tablas: client, garment_order, payment
//-- Qué devuelve: una fila por abono, con quién pagó, por qué pedido,
//-- cuánto abonó y cuánto saldo tiene ahora ese pedido.
//-- ---------------------------------------------------------------------

db.payment.aggregate([



    //Abonos + Pedidos
    {
        $lookup:{
            from:"garment_order",
            localField: "garment_order_id",
            foreignField:"garment_order_id",
            as:"pedido"
        }
    },

    {
        $unwind: "$pedido"
    },

    //+ Clientes

    {
        $lookup:{
            from:"client",
            localField:"pedido.client_id",
            foreignField:"client_id",
            as: "cliente"
        }
    },

    {
        $unwind:"$cliente"
    },

    {
        $project:{

            _id:0,
            Abono:"$payment_id",

            Cliente:{

                $concat:[
                    "$cliente.first_name", " ", "$cliente.last_name"
                ]
            },

            Pedido: "$pedido.description",
            Abonado:"$amount",
            Saldo_Pendiente: "$pedido.balance_due"
        }
    },

    {
        $sort:{Abono:1}
    }
])

//----------------------------------------------------------------------------------------------

//-- ---------------------------------------------------------------------
//-- CONSULTA 3: Pedidos por entregar con la última medida del cliente  (4 tablas)
//-- Tablas: client, department, measurement, garment_order
//-- Qué devuelve: por cada pedido sin terminar (Pending / In_progress),
//-- el cliente, su dependencia, su medida más reciente y la fecha de
//-- entrega, ordenado por lo más urgente.
//-- La subconsulta con DISTINCT ON deja una sola medida por cliente
//-- (la más reciente según taken_at).
//-- ---------------------------------------------------------------------


db.garment_order.aggregate([

    // pedido + cliente
    {
        $lookup:{
            from: "client",
            localField: "client_id",
            foreignField: "client_id",
            as: "cliente"
        }
    },

    {
        $unwind: "$cliente"
    },

    // + medidas
    {
        $lookup:{
            from: "measurement",
            localField: "cliente.client_id",
            foreignField: "client_id",
            as: "medidas"
        }
    },

    {
        $unwind: "$medidas"
    },

    {
        $sort:{
            "medidas.taken_at": -1,
            "medidas.measurement_id": -1
        }
    },

    // + departamento
    {
        $lookup:{
            from: "department",
            localField: "cliente.department_id",
            foreignField: "department_id",
            as: "departamento"
        }
    },

    {
        $unwind: {
            path: "$departamento",
            preserveNullAndEmptyArrays: true
        }
    },

    // Filtro
    {
        $match:{
            status:{
                $in: ["Pending", "In_progress"]
            }
        }
    },

    // Agrupar y conservar la última medida por cliente
    {
        $group:{
            _id: {
                cliente: "$cliente.client_id",
                pedido: "$garment_order_id"
            },
            cliente: { $first: "$cliente" },
            departamento: { $first: "$departamento" },
            pedido: { $first: "$$ROOT" },
            medida: { $first: "$medidas" }
        }
    },

    // Consulta
    {
        $project:{

            _id: 0,

            Cliente: {
                $concat:[
                    "$cliente.first_name", " ", "$cliente.last_name"
                ]
            },

            Dependencia: "$departamento.name",
            Medida_mas_reciente: "$medida.taken_at",
            Medida_Busto: "$medida.bust_circumference_cb",
            Medida_Cintura: "$medida.waist_circumference_cc",
            Medida_Cadera: "$medida.hip_circumference_ck",
            Descripcion_pedido: "$pedido.description",
            Fecha_entrega: "$pedido.delivery_date",
            Saldo_pendiente: "$pedido.balance_due"

        }
    },

    {
        $sort: { Fecha_entrega: 1 }
    }

])